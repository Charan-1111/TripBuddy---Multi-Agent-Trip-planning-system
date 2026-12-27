"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type {
  ApiInspectorState,
  ChatMessage,
  PlanningStatus,
  TravelApiRequest,
  TravelApiResponse,
  TravelConversation,
  TravelIntent,
  TravelResult,
  Trip,
} from "../components/studio/types";
import {
  createEmptyConversation,
  loadConversationForScope,
  saveConversationForScope,
} from "../utils/conversationStorage";
import {
  buildClarificationMessage,
  buildEditIntentMessage,
  contextualizeShortReply,
  parseDecimalValue,
  type ClarificationFormValues,
} from "../utils/travelIntent";
import { submitTravelRequest } from "../services/travelApi";
import { hydratePartialTripFromBackend } from "../utils/travelResponse";

export type ConversationAction =
  | { type: "LOAD"; conversation: TravelConversation }
  | { type: "RESET" }
  | {
      type: "SUBMIT_START";
      userMessage?: ChatMessage;
      isUpdate: boolean;
    }
  | { type: "CLARIFICATION"; data: TravelApiResponse }
  | { type: "COMPLETED"; data: TravelApiResponse; trip: Trip }
  | { type: "INCOMPLETE"; data: TravelApiResponse }
  | { type: "ERROR"; message: string }
  | { type: "CANCEL" }
  | { type: "ATTACH_TRIP"; trip: Trip };

export function conversationReducer(
  state: TravelConversation,
  action: ConversationAction,
): TravelConversation {
  const now = new Date().toISOString();

  switch (action.type) {
    case "LOAD":
      return action.conversation;

    case "RESET":
      return createEmptyConversation();

    case "SUBMIT_START": {
      const status: PlanningStatus = action.isUpdate
        ? "updating"
        : "submitting";
      return {
        ...state,
        status,
        error: null,
        flightResults: null,
        hotelResults: null,
        legacyFlightResultsText: null,
        legacyHotelResultsText: null,
        messages: action.userMessage
          ? [...state.messages, action.userMessage]
          : state.messages,
        updatedAt: now,
      };
    }

    case "CLARIFICATION": {
      const { data } = action;
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "ai",
        text: data.answer,
        createdAt: now,
        clarificationFields: data.missing_fields,
      };
      return {
        ...state,
        threadId: data.thread_id,
        travelIntent: data.travel_intent ?? state.travelIntent,
        missingFields: data.missing_fields,
        clarificationRequired: true,
        flightResults: null,
        hotelResults: null,
        legacyFlightResultsText: null,
        legacyHotelResultsText: null,
        status: "awaiting_clarification",
        error: null,
        messages: [...state.messages, assistantMsg],
        updatedAt: now,
      };
    }

    case "COMPLETED": {
      const { data, trip } = action;
      const est =
        trip.apiEstimatedTotal ??
        parseDecimalValue(data.itinerary?.estimated_total_cost);
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "ai",
        text: data.answer,
        createdAt: now,
        flightResults: data.flight_results,
        hotelResults: data.hotel_results,
        legacyFlightResultsText: data.legacy_flight_results_text ?? null,
        legacyHotelResultsText: data.legacy_hotel_results_text ?? null,
        draft: {
          tripId: trip.id,
          destination: trip.locationLabel,
          duration: trip.days.length,
          estInr: est,
          currency: trip.itineraryCurrency ?? "INR",
          recs: (trip.recommendations ?? []).slice(0, 3).map((r) => r.text),
        },
      };
      return {
        ...state,
        threadId: data.thread_id,
        travelIntent: data.travel_intent ?? state.travelIntent,
        missingFields: [],
        clarificationRequired: false,
        flightResults: data.flight_results,
        hotelResults: data.hotel_results,
        legacyFlightResultsText: data.legacy_flight_results_text ?? null,
        legacyHotelResultsText: data.legacy_hotel_results_text ?? null,
        status: "completed",
        activeTripId: trip.id,
        error: null,
        messages: [...state.messages, assistantMsg],
        updatedAt: now,
      };
    }

    case "INCOMPLETE": {
      const { data } = action;
      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "ai",
        text:
          data.answer.trim() ||
          "The itinerary could not be generated completely yet. Please clarify or retry.",
        createdAt: now,
        isIncomplete: true,
        flightResults: data.flight_results,
        hotelResults: data.hotel_results,
        legacyFlightResultsText: data.legacy_flight_results_text ?? null,
        legacyHotelResultsText: data.legacy_hotel_results_text ?? null,
      };
      return {
        ...state,
        threadId: data.thread_id,
        travelIntent: data.travel_intent ?? state.travelIntent,
        missingFields: data.missing_fields,
        clarificationRequired: false,
        flightResults: data.flight_results,
        hotelResults: data.hotel_results,
        legacyFlightResultsText: data.legacy_flight_results_text ?? null,
        legacyHotelResultsText: data.legacy_hotel_results_text ?? null,
        status: data.missing_fields.length > 0 ? "awaiting_clarification" : "idle",
        error: null,
        messages: [...state.messages, assistantMsg],
        updatedAt: now,
      };
    }

    case "ERROR":
      return {
        ...state,
        status: "error",
        error: action.message,
        updatedAt: now,
      };

    case "CANCEL": {
      const fallbackStatus: PlanningStatus = state.clarificationRequired
        ? "awaiting_clarification"
        : state.activeTripId
          ? "completed"
          : "idle";
      return {
        ...state,
        status: fallbackStatus,
        updatedAt: now,
      };
    }

    case "ATTACH_TRIP": {
      const { trip } = action;
      return {
        ...createEmptyConversation(),
        threadId: trip.threadId ?? null,
        travelIntent: trip.travelIntent ?? null,
        flightResults: trip.flightResults ?? null,
        hotelResults: trip.hotelResults ?? null,
        legacyFlightResultsText: trip.legacyFlightResultsText ?? null,
        legacyHotelResultsText: trip.legacyHotelResultsText ?? null,
        activeTripId: trip.id,
        status: "completed",
        messages: trip.rawAnswer
          ? [
              {
                id: `restored-${trip.id}`,
                role: "ai",
                text: trip.rawAnswer,
                flightResults: trip.flightResults ?? null,
                hotelResults: trip.hotelResults ?? null,
                legacyFlightResultsText: trip.legacyFlightResultsText ?? null,
                legacyHotelResultsText: trip.legacyHotelResultsText ?? null,
                draft: {
                  tripId: trip.id,
                  destination: trip.locationLabel,
                  duration: trip.days.length,
                  estInr: trip.apiEstimatedTotal ?? null,
                  currency: trip.itineraryCurrency ?? "INR",
                  recs: (trip.recommendations ?? [])
                    .slice(0, 3)
                    .map((r) => r.text),
                },
              },
            ]
          : [],
      };
    }

    default:
      return state;
  }
}

export interface UseTravelConversationOptions {
  accountScope: string;
  trips: Trip[];
  onTripCompleted: (trip: Trip, openStudio: boolean) => void;
  onTripIncomplete?: (trip: Trip) => void;
  onNotify?: (message: string) => void;
}

interface PendingPayloadRecord {
  submittedMessage: string;
  threadId: string | null;
  latitude: number | null;
  longitude: number | null;
  openStudioOnComplete: boolean;
  existingTrip: Trip | null;
}

export function useTravelConversation({
  accountScope,
  trips,
  onTripCompleted,
  onTripIncomplete,
  onNotify,
}: UseTravelConversationOptions) {
  const [conversation, dispatch] = useReducer(
    conversationReducer,
    undefined,
    () => createEmptyConversation(),
  );

  const [inspector, setInspector] = useState<ApiInspectorState>(() => ({
    threadId: null,
    status: "ready",
    planningStatus: "idle",
    httpStatus: null,
    lastLatencyMs: null,
    lastLlmCalls: null,
    lastSource: null,
    travelIntent: null,
    clarificationRequired: false,
    missingFields: [],
    lastRequest: null,
    lastResponse: null,
  }));

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [canRetry, setCanRetry] = useState(false);

  const activeRequestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastPayloadRef = useRef<PendingPayloadRecord | null>(null);
  const prevScopeRef = useRef(accountScope);
  const hydratedRef = useRef(false);

  const clearTimersAndAbort = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (abortControllerRef.current) {
      try {
        abortControllerRef.current.abort();
      } catch {
        // ignore abort error
      }
      abortControllerRef.current = null;
    }
    setElapsedSeconds(0);
  }, []);

  // Load persisted conversation after mount (prevents SSR/client hydration mismatch)
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const loaded = loadConversationForScope(accountScope);
      hydratedRef.current = true;
      dispatch({ type: "LOAD", conversation: loaded });
      setInspector({
        threadId: loaded.threadId,
        status: loaded.clarificationRequired
          ? "clarification"
          : loaded.activeTripId
            ? "live"
            : "ready",
        planningStatus: loaded.status,
        httpStatus: null,
        lastLatencyMs: null,
        lastLlmCalls: null,
        lastSource: null,
        travelIntent: loaded.travelIntent,
        clarificationRequired: loaded.clarificationRequired,
        missingFields: loaded.missingFields,
        lastRequest: null,
        lastResponse: null,
      });
    });
    return () => {
      cancelled = true;
    };
  }, [accountScope]);

  // Account switching isolation (TC15)
  useEffect(() => {
    if (prevScopeRef.current !== accountScope) {
      prevScopeRef.current = accountScope;
      activeRequestIdRef.current += 1;
      clearTimersAndAbort();
      lastPayloadRef.current = null;
      queueMicrotask(() => setCanRetry(false));
    }
  }, [accountScope, clearTimersAndAbort]);

  // Persist conversation whenever it updates after initial hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveConversationForScope(accountScope, conversation);
  }, [accountScope, conversation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      activeRequestIdRef.current += 1;
      clearTimersAndAbort();
    };
  }, [clearTimersAndAbort]);

  const isBusy =
    conversation.status === "submitting" || conversation.status === "updating";

  const executeApiTurn = useCallback(
    async (
      record: PendingPayloadRecord,
      visibleUserMessage?: string,
    ): Promise<TravelResult | null> => {
      if (isBusy) return null;

      const requestId = ++activeRequestIdRef.current;
      clearTimersAndAbort();

      const controller = new AbortController();
      abortControllerRef.current = controller;

      const isUpdate = Boolean(record.existingTrip || conversation.activeTripId);
      const userMsg: ChatMessage | undefined = visibleUserMessage
        ? {
            id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: "user",
            text: visibleUserMessage,
            createdAt: new Date().toISOString(),
          }
        : undefined;

      lastPayloadRef.current = record;
      setCanRetry(true);
      dispatch({ type: "SUBMIT_START", userMessage: userMsg, isUpdate });

      const optimisticReq: TravelApiRequest = {
        message: record.submittedMessage,
        ...(record.threadId ? { thread_id: record.threadId } : {}),
        ...(record.latitude !== null && record.longitude !== null
          ? { latitude: record.latitude, longitude: record.longitude }
          : {}),
      };

      setInspector((prev) => ({
        ...prev,
        status: "loading",
        planningStatus: isUpdate ? "updating" : "submitting",
        lastRequest: optimisticReq,
      }));

      const startTs = performance.now();
      timerIntervalRef.current = setInterval(() => {
        setElapsedSeconds((performance.now() - startTs) / 1000);
      }, 150);

      const outcome = await submitTravelRequest({
        message: record.submittedMessage,
        threadId: record.threadId,
        latitude: record.latitude,
        longitude: record.longitude,
        signal: controller.signal,
        existingTrip: record.existingTrip,
      });

      if (requestId !== activeRequestIdRef.current) {
        return null;
      }

      clearTimersAndAbort();

      const { result, httpStatus, latencyMs, rawResponse, sanitizedRequest } =
        outcome;

      if (result.kind === "clarification") {
        dispatch({ type: "CLARIFICATION", data: result.data });
        setInspector({
          threadId: result.data.thread_id,
          status: "clarification",
          planningStatus: "awaiting_clarification",
          httpStatus,
          lastLatencyMs: latencyMs,
          lastLlmCalls: result.data.llm_calls,
          lastSource: "clarification_response",
          travelIntent: result.data.travel_intent,
          clarificationRequired: true,
          missingFields: result.data.missing_fields,
          lastRequest: sanitizedRequest,
          lastResponse: result.data,
        });
        return result;
      }

      if (result.kind === "completed") {
        dispatch({
          type: "COMPLETED",
          data: result.data,
          trip: result.trip,
        });
        setInspector({
          threadId: result.data.thread_id,
          status: "live",
          planningStatus: "completed",
          httpStatus,
          lastLatencyMs: latencyMs,
          lastLlmCalls: result.data.llm_calls,
          lastSource: "live_backend",
          travelIntent: result.data.travel_intent,
          clarificationRequired: false,
          missingFields: [],
          lastRequest: sanitizedRequest,
          lastResponse: result.data,
        });
        onTripCompleted(result.trip, record.openStudioOnComplete);
        onNotify?.(
          record.existingTrip
            ? `Updated ${result.trip.destination} itinerary!`
            : `Trip to ${result.trip.destination} is ready!`,
        );
        return result;
      }

      if (result.kind === "incomplete") {
        dispatch({ type: "INCOMPLETE", data: result.data });
        setInspector({
          threadId: result.data.thread_id,
          status: "incomplete",
          planningStatus:
            result.data.missing_fields.length > 0
              ? "awaiting_clarification"
              : "idle",
          httpStatus,
          lastLatencyMs: latencyMs,
          lastLlmCalls: result.data.llm_calls,
          lastSource: "incomplete_response",
          travelIntent: result.data.travel_intent,
          clarificationRequired: result.data.clarification_required,
          missingFields: result.data.missing_fields,
          lastRequest: sanitizedRequest,
          lastResponse: result.data,
        });
        const hasUsefulPartialData = Boolean(
          result.data.travel_intent?.destination ||
            result.data.flight_results ||
            result.data.hotel_results ||
            result.data.legacy_flight_results_text ||
            result.data.legacy_hotel_results_text,
        );
        if (hasUsefulPartialData && onTripIncomplete) {
          onTripIncomplete(
            hydratePartialTripFromBackend(result.data, record.existingTrip),
          );
        }
        return result;
      }

      // Error or abort
      if (result.aborted) {
        dispatch({ type: "CANCEL" });
        setInspector((prev) => ({
          ...prev,
          status: conversation.clarificationRequired
            ? "clarification"
            : conversation.activeTripId
              ? "live"
              : "ready",
          planningStatus: conversation.clarificationRequired
            ? "awaiting_clarification"
            : conversation.activeTripId
              ? "completed"
              : "idle",
        }));
        return result;
      }

      dispatch({ type: "ERROR", message: result.message });
      setInspector((prev) => ({
        ...prev,
        status: "error",
        planningStatus: "error",
        httpStatus,
        lastLatencyMs: latencyMs,
        lastSource: "failed_request",
        lastRequest: sanitizedRequest,
        lastResponse:
          typeof rawResponse === "object" && rawResponse !== null
            ? (rawResponse as Record<string, unknown>)
            : { error: result.message },
      }));
      return result;
    },
    [
      clearTimersAndAbort,
      conversation.activeTripId,
      conversation.clarificationRequired,
      isBusy,
      onNotify,
      onTripCompleted,
      onTripIncomplete,
    ],
  );

  const sendMessage = useCallback(
    async (
      rawInput: string,
      options?: {
        latitude?: number | null;
        longitude?: number | null;
        openStudioOnComplete?: boolean;
        skipContextualization?: boolean;
      },
    ): Promise<TravelResult | null> => {
      const trimmed = rawInput.trim();
      if (!trimmed || isBusy) return null;

      const { visibleMessage, submittedMessage } =
        options?.skipContextualization
          ? { visibleMessage: trimmed, submittedMessage: trimmed }
          : contextualizeShortReply(trimmed, conversation.missingFields);

      const existingTrip =
        (conversation.activeTripId
          ? trips.find((t) => t.id === conversation.activeTripId)
          : null) ??
        (conversation.threadId
          ? trips.find((t) => t.threadId === conversation.threadId)
          : null) ??
        null;

      return executeApiTurn(
        {
          submittedMessage,
          threadId: conversation.threadId,
          latitude: options?.latitude ?? null,
          longitude: options?.longitude ?? null,
          openStudioOnComplete: options?.openStudioOnComplete ?? false,
          existingTrip,
        },
        visibleMessage,
      );
    },
    [
      conversation.activeTripId,
      conversation.missingFields,
      conversation.threadId,
      executeApiTurn,
      isBusy,
      trips,
    ],
  );

  const submitClarification = useCallback(
    async (
      values: ClarificationFormValues,
      options?: {
        latitude?: number | null;
        longitude?: number | null;
      },
    ) => {
      const message = buildClarificationMessage(
        values,
        conversation.missingFields,
      );
      if (!message) return null;
      return sendMessage(message, {
        ...options,
        skipContextualization: true,
      });
    },
    [conversation.missingFields, sendMessage],
  );

  const modifyIntentField = useCallback(
    async (
      field: keyof TravelIntent | string,
      value: string,
      currency?: string | null,
    ) => {
      const msg = buildEditIntentMessage(field, value, currency);
      return sendMessage(msg, { skipContextualization: true });
    },
    [sendMessage],
  );

  const retryLastRequest = useCallback(async () => {
    const last = lastPayloadRef.current;
    if (!last || isBusy) return null;
    return executeApiTurn(last);
  }, [executeApiTurn, isBusy]);

  const cancelActiveRequest = useCallback(() => {
    activeRequestIdRef.current += 1;
    clearTimersAndAbort();
    dispatch({ type: "CANCEL" });
    setInspector((prev) => ({
      ...prev,
      status: conversation.clarificationRequired
        ? "clarification"
        : conversation.activeTripId
          ? "live"
          : "ready",
      planningStatus: conversation.clarificationRequired
        ? "awaiting_clarification"
        : conversation.activeTripId
          ? "completed"
          : "idle",
    }));
    onNotify?.("Request cancelled");
  }, [
    clearTimersAndAbort,
    conversation.activeTripId,
    conversation.clarificationRequired,
    onNotify,
  ]);

  const startNewConversation = useCallback(() => {
    activeRequestIdRef.current += 1;
    clearTimersAndAbort();
    lastPayloadRef.current = null;
    setCanRetry(false);
    dispatch({ type: "RESET" });
    setInspector({
      threadId: null,
      status: "ready",
      planningStatus: "idle",
      httpStatus: null,
      lastLatencyMs: null,
      lastLlmCalls: null,
      lastSource: null,
      travelIntent: null,
      clarificationRequired: false,
      missingFields: [],
      lastRequest: null,
      lastResponse: null,
    });
  }, [clearTimersAndAbort]);

  const switchConversationForTrip = useCallback(
    (trip: Trip) => {
      if (conversation.activeTripId === trip.id) return;
      activeRequestIdRef.current += 1;
      clearTimersAndAbort();
      lastPayloadRef.current = null;
      setCanRetry(false);
      dispatch({ type: "ATTACH_TRIP", trip });
      setInspector((prev) => ({
        ...prev,
        threadId: trip.threadId ?? null,
        status: trip.isSample ? "sample" : trip.threadId ? "live" : "ready",
        planningStatus: "completed",
        travelIntent: trip.travelIntent ?? null,
        clarificationRequired: false,
        missingFields: [],
      }));
    },
    [clearTimersAndAbort, conversation.activeTripId],
  );

  const markInspectorSample = useCallback((sampleResp: TravelApiResponse) => {
    setInspector((prev) => ({
      ...prev,
      status: "sample",
      planningStatus: "completed",
      httpStatus: 200,
      lastLatencyMs: 0,
      lastLlmCalls: sampleResp.llm_calls,
      lastSource: "explicit_sample",
      travelIntent: sampleResp.travel_intent,
      clarificationRequired: false,
      missingFields: [],
      lastResponse: sampleResp,
    }));
  }, []);

  return {
    conversation,
    inspector,
    elapsedSeconds,
    isBusy,
    canRetry,
    sendMessage,
    submitClarification,
    modifyIntentField,
    retryLastRequest,
    cancelActiveRequest,
    startNewConversation,
    switchConversationForTrip,
    markInspectorSample,
  };
}
