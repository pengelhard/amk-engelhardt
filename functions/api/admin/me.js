import { behandleMe, methodeNichtErlaubt } from "./_lib.js";

export function onRequest(context) {
  if (context.request.method !== "GET") return methodeNichtErlaubt();
  return behandleMe(context.request, context.env);
}
