"use server";

import type { DocumentType } from "@prisma/client";
import type { z } from "zod";
import { AppError } from "@/core/domain/errors";
import { runAction, toResult, type ActionResult } from "../run-action";
import type {
  approveDriverSchema,
  answerOfferSchema,
  bookingIdSchema,
  changePasswordSchema,
  changeRoleSchema,
  createBookingSchema,
  payBookingSchema,
  paymentIdSchema,
  profileSchema,
  publishTripSchema,
  registerSchema,
  rejectDriverSchema,
  reviewSchema,
  tripIdSchema,
  truckIdSchema,
  truckSchema,
} from "../schemas";
import * as accounts from "../services/accounts";
import * as admin from "../services/admin";
import * as bookings from "../services/bookings";
import * as documents from "../services/documents";
import * as trips from "../services/trips";
import * as trucks from "../services/trucks";

// Every action below runs as the signed-in user; the services check roles, ownership and input.
type Result<T = void> = Promise<ActionResult<T>>;

export const registerAction = async (input: z.input<typeof registerSchema>): Result =>
  toResult(() => accounts.registerAccount(input));

export const updateProfileAction = async (input: z.input<typeof profileSchema>): Result =>
  runAction((actor) => accounts.updateProfile(actor, input));

export const changePasswordAction = async (input: z.input<typeof changePasswordSchema>): Result =>
  // The change ends this session: refreshing now would show the login page before the form signs in again.
  runAction((actor) => accounts.changePassword(actor, input), { refresh: false });

export const createBookingAction = async (input: z.input<typeof createBookingSchema>): Result<{ id: string }> =>
  runAction((actor) => bookings.createBooking(actor, input));

export const answerOfferAction = async (input: z.input<typeof answerOfferSchema>): Result =>
  runAction((actor) => bookings.answerOffer(actor, input));

export const cancelBookingAction = async (input: z.input<typeof bookingIdSchema>): Result =>
  runAction((actor) => bookings.cancelBooking(actor, input));

export const payBookingAction = async (input: z.input<typeof payBookingSchema>): Result =>
  runAction((actor) => bookings.payBooking(actor, input));

export const reviewBookingAction = async (input: z.input<typeof reviewSchema>): Result =>
  runAction((actor) => bookings.reviewBooking(actor, input));

export const publishTripAction = async (input: z.input<typeof publishTripSchema>): Result<{ id: string }> =>
  runAction((actor) => trips.publishTrip(actor, input));

export const startTripAction = async (input: z.input<typeof tripIdSchema>): Result =>
  runAction((actor) => trips.startTrip(actor, input));

export const completeTripAction = async (input: z.input<typeof tripIdSchema>): Result =>
  runAction((actor) => trips.completeTrip(actor, input));

export const cancelTripAction = async (input: z.input<typeof tripIdSchema>): Result =>
  runAction((actor) => trips.cancelTrip(actor, input));

export const saveTruckAction = async (input: z.input<typeof truckSchema>): Result<{ id: string }> =>
  runAction((actor) => trucks.saveTruck(actor, input));

export const submitDocumentAction = async (form: FormData): Result<{ id: string }> =>
  runAction(async (actor) => {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new AppError("INVALID", "Choisissez un fichier.");
    if (file.size > documents.MAX_DOCUMENT_BYTES) throw new AppError("INVALID", "Le fichier dépasse 4 Mo.");
    // The service checks the type against the list of accepted documents.
    const type = String(form.get("type")) as DocumentType;
    return documents.submitDocument(actor, { type, bytes: new Uint8Array(await file.arrayBuffer()) });
  });

export const approveDriverAction = async (input: z.input<typeof approveDriverSchema>): Result =>
  runAction((actor) => admin.approveDriver(actor, input));

export const rejectDriverAction = async (input: z.input<typeof rejectDriverSchema>): Result =>
  runAction((actor) => admin.rejectDriver(actor, input));

export const verifyTruckAction = async (input: z.input<typeof truckIdSchema>): Result =>
  runAction((actor) => admin.verifyTruck(actor, input));

export const settlePaymentAction = async (input: z.input<typeof paymentIdSchema>): Result =>
  runAction((actor) => admin.settlePayment(actor, input));

export const changeUserRoleAction = async (input: z.input<typeof changeRoleSchema>): Result =>
  runAction((actor) => admin.changeUserRole(actor, input));
