"use client";

// Next exports the props it passes only from this internal path; typing them with it makes
// the type check fail if a later Next renames them.
import type { ErrorInfo } from "next/dist/client/components/error-boundary";
import { ErrorView } from "@/app/views/ErrorView";

// When a page of this language fails to render, e.g. when Redis can't be reached.
export default function GermanError({ retry }: ErrorInfo) {
  return <ErrorView locale="de" retry={retry} />;
}
