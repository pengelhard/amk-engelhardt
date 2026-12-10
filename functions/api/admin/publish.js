import { behandlePublish, methodeNichtErlaubt } from "./_lib.js";

export function onRequest(context) {
  if (context.request.method !== "POST") return methodeNichtErlaubt();
  return behandlePublish(context.request, context.env);
}
