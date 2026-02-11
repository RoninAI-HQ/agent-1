import "dotenv/config";
import readline from "readline";
import Agent from "./src/core/Agent.js";
import ToolRegistry from "./src/core/ToolRegistry.js";
import { ToolDeniedError } from "./src/core/ToolExecutor.js";
import PermissionManager from "./src/core/PermissionManager.js";
import { createAgentConfig } from "./src/config/index.js";
import { BROWSER_TOOL_NAMES, createBrowserTools } from "./src/tools/browser/index.js";
import { initLLMClient } from "./src/core/client.js";
import { DEFAULT_MODELS } from "./src/core/providers/index.js";
import DebugLogger from "./src/debug/DebugLogger.js";
import { parseCLI, generateHelp } from "./src/cli/index.js";
import { ProgressRenderer as ProgressLogger } from "./src/display/index.js";

async function main() {
  const renderer = new ProgressLogger();
  
  const { config, errors } = parseCLI( process.argv );
  if( errors.length > 0 ) {
    errors.forEach( err => console.error( `Error: ${err}` ) );
    console.error( "\n" + generateHelp() );
    process.exit( 1 );
  }

  try {
    initLLMClient(config.provider, { 
      defaultModel: config.model || DEFAULT_MODELS[ config.provider ]
    });
  } catch (error) {
    console.error( error.message );
    process.exit(1);
  }

  renderer.renderProvider( config.provider, ( config.model || DEFAULT_MODELS[ config.provider ] ) );

  const browserTools = createBrowserTools();

  const agentConfig = createAgentConfig({
    browserToolNames: BROWSER_TOOL_NAMES,
    browserTools,
    provider: config.provider,
    model: config.model
  });

  const { agent, approvalHandler } = await createAgent(agentConfig);

  renderer.attach(agent);

  if (config.debug) {
    const debugLogger = new DebugLogger(agent);
    renderer.renderDebug(debugLogger.getDir());
  }

  renderer.renderTask(config.task);

  try {
    const startTime = Date.now();
    const result = await agent.run( config.task );
    const elapsed = Date.now() - startTime;

    renderer.renderResult( result, elapsed );

  } catch( error ) {
    if( error instanceof ToolDeniedError ) {
      renderer.renderAborted( error.message );
    } else {
      throw error;
    }
  } finally {
    await agent.close();
    approvalHandler.close();
  }
}

main().catch(console.error);

// --- Helpers ---

async function createAgent(agentConfig) {
  const registry = new ToolRegistry();
  registry.registerMany(agentConfig.toolImplementations);

  const permissionManager = new PermissionManager(process.cwd());
  await permissionManager.loadPermissions();

  const approvalHandler = createApprovalHandler();
  permissionManager.setApprovalHandler(approvalHandler.handler);

  const agent = new Agent(agentConfig, registry, {
    verbose: true,
    permissionManager
  });
  return { agent, approvalHandler };
}

function createApprovalHandler() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const handler = async (toolName, input) => {
    console.log(`\n[APPROVAL]\nTool: ${toolName}`);
    console.log(`Input: ${JSON.stringify(input, null, 2)}`);

    return new Promise((resolve) => {
      rl.question("Allow? [y]es / [n]o / [a]lways: ", (answer) => {
        const normalized = answer.toLowerCase().trim();

        if (normalized === "y" || normalized === "yes") {
          resolve({ approved: true, persist: false });
        } else if (normalized === "a" || normalized === "always") {
          resolve({ approved: true, persist: true });
        } else {
          resolve({ approved: false, persist: false });
        }
      });
    });
  };

  return { handler, close: () => rl.close() };
}
