import { axios } from "@pipedream/platform";
import { WORKSPACE_PATTERN } from "./common/constants.mjs";
import { idempotencyKey } from "./common/utils.mjs";

export default {
  type: "app",
  app: "hollyhr",
  propDefinitions: {
    personId: {
      type: "string",
      label: "Person ID",
      description: "The ID of a person in HollyHR, e.g. `per_8k2m4n6p9q3r`. Use **List People** to find it (the `id` field).",
      async options({ prevContext }) {
        // The last page came back without a next cursor: there is no more.
        if (prevContext?.cursor === null) {
          return [];
        }
        const {
          data, pagination,
        } = await this.listPeople({
          params: {
            limit: 100,
            cursor: prevContext?.cursor,
          },
        });
        return {
          options: data.map((person) => ({
            label: person.display_name,
            value: person.id,
          })),
          context: {
            cursor: pagination?.next_cursor ?? null,
          },
        };
      },
    },
    timeOffId: {
      type: "string",
      label: "Time-off ID",
      description: "The ID of a pending time-off request, e.g. `tof_3n5p7q9r2s4t`. Use **List Time Off** with `status` set to `pending_approval` to find it (the `id` field), or map it from the **New Time-Off Request (Instant)** source.",
      async options({ prevContext }) {
        // The last page came back without a next cursor: there is no more.
        if (prevContext?.cursor === null) {
          return [];
        }
        const {
          data, pagination,
        } = await this.listTimeOff({
          params: {
            limit: 100,
            status: "pending_approval",
            cursor: prevContext?.cursor,
          },
        });
        return {
          options: data.map((timeOff) => ({
            label: `${timeOff.type}: ${timeOff.start_date} to ${timeOff.end_date}`,
            value: timeOff.id,
          })),
          context: {
            cursor: pagination?.next_cursor ?? null,
          },
        };
      },
    },
    limit: {
      type: "integer",
      label: "Limit",
      description: "Maximum number of records to return in one page, e.g. `25`. Defaults to `25`; the most allowed is `100`.",
      optional: true,
      min: 1,
      max: 100,
    },
    cursor: {
      type: "string",
      label: "Cursor",
      description: "The `pagination.next_cursor` value from a previous call, to fetch the next page, e.g. `eyJpZCI6IjEyMyJ9`. Leave empty for the first page.",
      optional: true,
    },
  },
  methods: {
    _baseUrl() {
      const workspace = String(this.$auth.workspace ?? "").trim()
        .toLowerCase();
      if (!WORKSPACE_PATTERN.test(workspace)) {
        throw new Error("The HollyHR workspace must be the part before .hollyhr.com, e.g. `acme` for https://acme.hollyhr.com.");
      }
      return `https://${workspace}.hollyhr.com/api/v1`;
    },
    _makeRequest({
      $ = this, headers, ...args
    }) {
      return axios($, {
        baseURL: this._baseUrl(),
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${this.$auth.api_key}`,
          ...headers,
        },
        ...args,
      });
    },
    getMe(args = {}) {
      return this._makeRequest({
        url: "/me",
        ...args,
      });
    },
    listPeople(args = {}) {
      return this._makeRequest({
        url: "/people",
        ...args,
      });
    },
    createPerson(args = {}) {
      return this._makeRequest({
        method: "POST",
        url: "/people",
        ...args,
      });
    },
    listTimeOff(args = {}) {
      return this._makeRequest({
        url: "/time-off",
        ...args,
      });
    },
    getTimeOff({
      timeOffId, ...args
    }) {
      return this._makeRequest({
        url: `/time-off/${encodeURIComponent(timeOffId)}`,
        ...args,
      });
    },
    async _getResourceEtag({
      $, url, what,
    }) {
      const { headers } = await this._makeRequest({
        $,
        url,
        returnFullResponse: true,
      });
      const resourceEtag = headers["hollyhr-resource-etag"];
      if (!resourceEtag) {
        throw new Error(`HollyHR did not return the ${what}'s current version, so the change was not sent.`);
      }
      return resourceEtag;
    },
    /**
     * Approves or declines a pending request. HollyHR only accepts a decision made
     * against the request's current version, so this reads the version first. The
     * idempotency key is tied to that version, so a retry of the same decision
     * replays the first result instead of deciding twice.
     */
    async decideTimeOff({
      $, timeOffId, decision, data,
    }) {
      const url = `/time-off/${encodeURIComponent(timeOffId)}`;
      const resourceEtag = await this._getResourceEtag({
        $,
        url,
        what: "time-off request",
      });
      return this._makeRequest({
        $,
        method: "POST",
        url: `${url}/${decision}`,
        headers: {
          "Idempotency-Key": idempotencyKey(decision, timeOffId, resourceEtag),
          "If-Match": resourceEtag,
        },
        data,
      });
    },
    createWebhook(args = {}) {
      return this._makeRequest({
        method: "POST",
        url: "/webhooks",
        ...args,
      });
    },
    async disableWebhook({
      $, webhookId,
    }) {
      const url = `/webhooks/${encodeURIComponent(webhookId)}`;
      const resourceEtag = await this._getResourceEtag({
        $,
        url,
        what: "webhook",
      });
      return this._makeRequest({
        $,
        method: "DELETE",
        url,
        headers: {
          "Idempotency-Key": idempotencyKey("disable-webhook", webhookId, resourceEtag),
          "HollyHR-Resource-If-Match": resourceEtag,
        },
      });
    },
  },
};
