"use client";

import { useAccount } from "../components/account";
import { SentenceExercise } from "../components/sentence-exercise";

export default function TranslatePage() {
  const { learner } = useAccount();
  return <SentenceExercise key={learner?.chapp_user_id ?? "guest"} workbench />;
}
