import { behandleHistory, methodeNichtErlaubt } from "./_lib.js";

export function onRequest(context) {
  if (context.request.method !== "GET") return methodeNichtErlaubt();
  return behandleHistory(context.request, context.env);
}
