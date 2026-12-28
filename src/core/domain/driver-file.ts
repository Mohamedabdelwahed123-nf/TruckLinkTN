export type StepState = "todo" | "waiting" | "done";

export interface DriverSteps {
  readonly documents: StepState;
  readonly truck: StepState;
  readonly review: StepState;
}

interface DriverFileInput {
  readonly isVerified: boolean;
  readonly documents: readonly { readonly status: string }[];
  readonly documentsNeeded: number;
  readonly trucks: number;
}

/** What a driver still has to do before publishing a first trip. */
export function driverSteps({ isVerified, documents, documentsNeeded, trucks }: DriverFileInput): DriverSteps {
  const usable = documents.filter(({ status }) => status === "PENDING" || status === "VALID").length;
  const complete = isVerified || usable >= documentsNeeded;
  return {
    documents: complete ? "done" : "todo",
    truck: trucks > 0 ? "done" : "todo",
    review: isVerified ? "done" : complete ? "waiting" : "todo",
  };
}
