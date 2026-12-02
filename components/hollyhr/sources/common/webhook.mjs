import crypto from "crypto";
import hollyhr from "../../hollyhr.app.mjs";
import { UNREACHABLE_STATUSES } from "../../common/constants.mjs";
import {
  idempotencyKey, isValidSignature,
} from "../../common/utils.mjs";

export default {
  props: {
    hollyhr,
    http: {
      type: "$.interface.http",
      customResponse: true,
    },
    db: "$.service.db",
  },
  methods: {
    _getWebhookId() {
      return this.db.get("webhookId");
    },
    _setWebhookId(webhookId) {
      this.db.set("webhookId", webhookId);
    },
    _getSigningSecret() {
      return this.db.get("signingSecret");
    },
    _setSigningSecret(secret) {
      this.db.set("signingSecret", secret);
    },
    /**
     * The HollyHR event this source listens for, e.g. `person.created`.
     */
    getEventType() {
      throw new Error("getEventType is not implemented");
    },
    getWebhookName() {
      throw new Error("getWebhookName is not implemented");
    },
    generateMeta() {
      throw new Error("generateMeta is not implemented");
    },
  },
  hooks: {
    async activate() {
      const { data: webhook } = await this.hollyhr.createWebhook({
        headers: {
          "Idempotency-Key": idempotencyKey("subscribe", this.http.endpoint, crypto.randomUUID()),
        },
        data: {
          // HollyHR keeps a disabled webhook's name reserved, so each one gets its own.
          name: `Pipedream: ${this.getWebhookName()} ${crypto.randomUUID().slice(0, 8)}`,
          url: this.http.endpoint,
          subscribed_events: [
            this.getEventType(),
          ],
        },
      });
      // HollyHR shows the signing secret once, when the webhook is created.
      this._setSigningSecret(webhook.signing_secret);
      this._setWebhookId(webhook.id);
    },
    async deactivate() {
      const webhookId = this._getWebhookId();
      if (webhookId) {
        try {
          await this.hollyhr.disableWebhook({
            webhookId,
          });
        } catch (err) {
          // Already deleted in HollyHR, or the key was revoked: nothing left to
          // switch off, and the source must still be removable.
          if (!UNREACHABLE_STATUSES.includes(err?.response?.status)) {
            throw err;
          }
        }
      }
      this._setWebhookId(null);
      this._setSigningSecret(null);
    },
  },
  async run({
    body, bodyRaw, headers,
  }) {
    // HollyHR signs the exact bytes it sends. Pipedream passes them as `bodyRaw`;
    // compact JSON re-serialises to the same bytes if it is ever missing.
    const valid = isValidSignature({
      secret: this._getSigningSecret(),
      rawBody: bodyRaw ?? JSON.stringify(body),
      timestamp: headers["hollyhr-webhook-timestamp"],
      signatureHeader: headers["hollyhr-webhook-signature"],
    });
    if (!valid) {
      this.http.respond({
        status: 401,
        body: "Invalid signature",
      });
      return;
    }
    this.http.respond({
      status: 200,
    });
    const resource = body?.data?.resource;
    if (body?.type !== this.getEventType() || !resource) {
      return;
    }
    const event = {
      ...resource,
      event: {
        id: body.id,
        type: body.type,
        occurred_at: body.occurred_at,
        source: body.data.source,
      },
    };
    this.$emit(event, this.generateMeta(event));
  },
};
