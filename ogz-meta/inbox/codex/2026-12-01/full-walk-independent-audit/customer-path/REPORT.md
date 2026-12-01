# Parent inspection of the customer checkout boundary

December 1, 2026. This is a bounded source inspection following Trey's instruction to cover what is needed to make the bot correct and launch. The future frontend worker has not received these observations. This is not a complete frontend audit, purchase test, billing-account inspection or proof of the public hostname's current behavior.

## Concrete source observations

| ID | Producer, consumer and consequence | Evidence and limits |
| --- | --- | --- |
| CP01 | The pricing page offers Starter, but the checkout configuration has no Starter price mapping. The page's handler sends only its tier. With this configuration, the backend resolves no price and returns 400 before any Stripe request. | `public/pricing.html:58–76,156–165`; `config/settings.json:3877–3885`; `foundation/ConfigLoader.js:601–608`; `public/stripe-checkout.js:66,72–83`. Core and Pro have mappings. The backend intentionally also accepts a raw price ID, but this page does not send one, so that alternate input does not repair this caller. No real request or failed customer purchase was observed. The intended Starter product/price remains a product decision, not an invented value. |
| CP02 | The homepage/pricing text promises a free month, while the canonical checkout setting supplies seven days to the created subscription. The success page itself says seven days. | `public/index.html:48,64`; `public/pricing.html:47–52,63,85,110`; `config/settings.json:3879`; `public/stripe-checkout.js:90–94`; `public/success.html:24–25`. The configured producer and its request consumer agree; the displayed offer disagrees. This does not establish actual subscription charges, dashboard-side Stripe overrides or a legal conclusion. Decide the intended commercial terms before changing either side. |
| CP03 | The success page unconditionally states that the subscription is active and email credentials are coming. It does not read the session ID or call the available checkout-status endpoint. | Complete `public/success.html:1–30`; `public/stripe-checkout.js:105–120`; success redirect includes the session ID in `config/settings.json:3880`. Current application source serves public files through `ogzprime-ssl-server.js:317–320`. Visiting/rendering this document alone therefore is not confirmation of payment, activation or credential delivery. The available endpoint retrieves provider status, but this page does not consume it. No account access was granted or purchase attempted in this inspection. |

## Fulfilment and access boundaries still requiring evidence

The pricing and homepage prose also promise subscription-dependent license invalidation (`public/pricing.html:132`, `public/index.html:181`). A targeted search of current `core`, `foundation`, `server`, `public`, `scripts`, `tools`, the runner and SSL server for Stripe webhook/subscription events, license activation/invalidation and common mail transports did not locate an implemented fulfilment chain. This bounded negative search is not proof that no external automation, separately hosted service or differently named implementation exists. That ownership must be identified before promising automated delivery; the audit does not authorize constructing a new licensing service.

The existing distribution page explicitly labels its embedded `userData` as simulated (`public/distribution-portal.html:695–708`), with a fixed plan, license and expiry. This is contrary evidence to treating that page as a working customer backend. It is not evidence that the fixed example grants access, that a real license was exposed, or that the page is an approved current product surface. Existing/reference page classification remains part of the frontend audit; no deletion is proposed here.

## Correct behavior and repair boundaries

- Checkout settings come from `services.checkout`; the checkout role obtains only its Stripe credential through the credential owner (`foundation/ConfigLoader.js:601–608`). Validation requires a nonempty mapping and nonempty IDs (`:1549–1565`). This inspection does not replace the complete configuration-provenance audit.
- An unknown unmapped tier is rejected before requesting payment (`public/stripe-checkout.js:77–83`). Preserve that behavior; do not invent a default price or silently send a customer to another product.
- Checkout create/status errors produce HTTP errors (`public/stripe-checkout.js:99–102,117–119`). This is separate from execution-path error handling in the trading bot. Generic UI failure text is not proof of a silent charge or successful activation.
- The smallest coherent future corrections would align the offered products with their actual configured mappings, derive or validate displayed terms against the chosen canonical terms, and have confirmation/fulfilment consumers report established state. This research chooses none of those product policies and installs no fallback, adapter, billing flow or runtime gate.

A later acceptance receipt should prove each offered product's route using synthetic provider responses first, then separately authorized provider/browser verification of the actual terms, identity, activation and delivery. Direct success-page access must not be counted as payment or provisioning proof. A source or HTTP delivery check alone is insufficient.

## Coverage and provenance

The adjacent manifest records current and HEAD file identities and exact read ranges. The full checkout service, pricing page and success page were read. Other files were read only at the named ranges or searched for the named references. One earlier guessed filename, `ogzprime-stripe.js`, was absent; `ecosystem.config.js:30–31` establishes `public/stripe-checkout.js` as the service entry. No absence or source claim relies on the guessed path.

No diagnostic was needed to establish these source mismatches; no production module was imported or executed. No browser, live HTTP endpoint, Stripe account, customer record, credential file, installed customer package or external fulfilment service was accessed. No production/config/state file, process or dependency changed. Source-backed observations remain separate from runtime incidents and completed repairs.
