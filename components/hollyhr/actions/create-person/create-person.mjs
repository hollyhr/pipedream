import crypto from "crypto";
import { ConfigurationError } from "@pipedream/platform";
import hollyhr from "../../hollyhr.app.mjs";
import { idempotencyKey } from "../../common/utils.mjs";

export default {
  key: "hollyhr-create-person",
  name: "Create Person",
  description: "Add a new person to HollyHR, for example a new starter from an applicant tracking system or a form."
    + " Only `firstName` and `lastName` are required. A `jobTitle` or `managerId` needs a `startDate`."
    + " Set `sourceRecordKey` to a stable ID from the source system (e.g. the candidate ID) so a retried step does not add the same person twice; without it every run adds a new person."
    + " Returns the new person, whose `id` is used by **List Time Off** and other HollyHR tools. Use **List People** first to check whether the person already exists."
    + " Needs an API key with the `people:write` scope on a Standard or Plus workspace."
    + " [See the documentation](https://developers.hollyhr.com/reference/people#create-a-person)",
  version: "0.0.1",
  type: "action",
  ai: "optimized",
  annotations: {
    destructiveHint: false,
    openWorldHint: true,
    readOnlyHint: false,
  },
  props: {
    hollyhr,
    firstName: {
      type: "string",
      label: "First Name",
      description: "The person's legal first name, 1 to 64 characters, e.g. `Aisha`.",
    },
    lastName: {
      type: "string",
      label: "Last Name",
      description: "The person's last name, 1 to 64 characters, e.g. `Rahman`.",
    },
    workEmail: {
      type: "string",
      label: "Work Email",
      description: "The person's work email address, e.g. `aisha.rahman@example.com`. Adding a person does not invite them to sign in.",
      optional: true,
    },
    preferredName: {
      type: "string",
      label: "Preferred Name",
      description: "The name the person goes by, if different from their first name, e.g. `Ash`.",
      optional: true,
    },
    jobTitle: {
      type: "string",
      label: "Job Title",
      description: "The person's job title, up to 128 characters, e.g. `Operations Manager`. Needs `startDate`.",
      optional: true,
    },
    startDate: {
      type: "string",
      label: "Start Date",
      description: "The person's employment start date as `YYYY-MM-DD`, e.g. `2026-08-01`. Required when `jobTitle` or `managerId` is set.",
      optional: true,
    },
    managerId: {
      propDefinition: [
        hollyhr,
        "personId",
      ],
      label: "Manager",
      description: "The ID of the person's line manager, e.g. `per_8k2m4n6p9q3r`. Use **List People** to find it (the `id` field). Needs `startDate`.",
      optional: true,
    },
    sourceRecordKey: {
      type: "string",
      label: "Source Record Key",
      description: "A stable ID for this person in the system the data comes from, e.g. `candidate-48213`. Retrying with the same key returns the person already added instead of adding a duplicate.",
      optional: true,
    },
  },
  async run({ $ }) {
    if ((this.jobTitle || this.managerId) && !this.startDate) {
      throw new ConfigurationError("A job title or manager needs a start date. Set `startDate`, e.g. `2026-08-01`.");
    }
    if (this.startDate && !/^\d{4}-\d{2}-\d{2}$/.test(this.startDate)) {
      throw new ConfigurationError(`Start date must be \`YYYY-MM-DD\`, e.g. \`2026-08-01\`; got \`${this.startDate}\`.`);
    }
    const { data: person } = await this.hollyhr.createPerson({
      $,
      headers: {
        "Idempotency-Key": idempotencyKey("create-person", this.sourceRecordKey || crypto.randomUUID()),
      },
      data: {
        first_name: this.firstName,
        last_name: this.lastName,
        work_email: this.workEmail || undefined,
        preferred_name: this.preferredName || undefined,
        job_title: this.jobTitle || undefined,
        start_date: this.startDate || undefined,
        manager_id: this.managerId || undefined,
      },
    });
    $.export("$summary", `Created person ${person.id}: ${person.display_name}`);
    return person;
  },
};
