import { behandleProdukt, methodeNichtErlaubt } from "./_lib.js";

export function onRequest(context) {
  if (context.request.method !== "GET") return methodeNichtErlaubt();
  return behandleProdukt(context.request, context.env);
}
