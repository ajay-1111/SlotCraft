import { env } from "cloudflare:workers";
import {
  getChatGPTUser,
  chatGPTSignInPath,
  chatGPTSignOutPath,
} from "../../chatgpt-auth";
import { handle } from "../../service.mjs";
export const dynamic = "force-dynamic";
export async function POST(req) {
  return handle(req, {
    env,
    user: await getChatGPTUser(),
    dev: import.meta.env.DEV,
    chatGPTSignInPath,
    chatGPTSignOutPath,
  });
}
