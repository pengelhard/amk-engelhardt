import { behandleLogin, methodeNichtErlaubt } from "./_lib.js";

export function onRequest(context) {
  if (context.request.method !== "POST") return methodeNichtErlaubt();
  return behandleLogin(context.request, context.env);
}
