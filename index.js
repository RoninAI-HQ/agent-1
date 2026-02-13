import "dotenv/config";
import readline from "readline";
import Agent from "./src/core/Agent.js";
import { ToolDeniedError } from "./src/core/ToolExecutor.js";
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

  renderer.renderProvider( config.provider, ( config.model || DEFAULT_MODELS[ config.provider ] ), process.env.LLM_BASE_URL );

  const approvalHandler = createCLIApprovalHandler();

  const agent = await Agent.create({
    provider: config.provider,
    model: config.model,
    approvalHandler: approvalHandler.handler,
    verbose: true
  });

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

function createCLIApprovalHandler() {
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
