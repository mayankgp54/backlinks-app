export type TrustSnapshot = {
  user_id: string;
  verified_websites: number;
  approved_websites: number;
  completed_requests: number;
  closed_requests: number;
  review_avg: number | null;
  review_count: number;
  avg_response_hours: number | null;
  open_reports: number;
  upheld_reports: number;
  open_flags: number;
  account_status: string;
};

export type TrustResult = {
  score: number;
  reasons: string[];
  verifiedAccount: boolean;
};

export function scoreTrust(snapshot: TrustSnapshot | null): TrustResult {
  if (!snapshot) {
    return {
      score: 0,
      reasons: ["Trust inputs are not available yet"],
      verifiedAccount: false,
    };
  }

  const reasons: string[] = [];
  let score = 0;

  if (snapshot.verified_websites > 0) {
    score += 20;
    reasons.push("Website ownership verified");
  } else {
    reasons.push("No verified website yet");
  }

  if (snapshot.closed_requests > 0) {
    const rate = snapshot.completed_requests / snapshot.closed_requests;
    score += Math.round(rate * 25);
    reasons.push(
      `Completion rate ${Math.round(rate * 100)}% (${snapshot.completed_requests}/${snapshot.closed_requests})`,
    );
  } else {
    score += 10;
    reasons.push("No closed requests yet");
  }

  if (snapshot.review_count > 0 && snapshot.review_avg != null) {
    score += Math.round((Number(snapshot.review_avg) / 5) * 25);
    reasons.push(
      `Review average ${Number(snapshot.review_avg).toFixed(1)} from ${snapshot.review_count}`,
    );
  } else {
    score += 10;
    reasons.push("No reviews yet");
  }

  if (snapshot.avg_response_hours == null) {
    score += 8;
    reasons.push("No response-time history yet");
  } else if (snapshot.avg_response_hours <= 24) {
    score += 15;
    reasons.push("Typical first response within 24 hours");
  } else if (snapshot.avg_response_hours <= 72) {
    score += 8;
    reasons.push("Typical first response within 3 days");
  } else {
    reasons.push("Typical first response takes longer than 3 days");
  }

  const reportPenalty = snapshot.upheld_reports * 5 + snapshot.open_reports * 2;
  const reportScore = Math.max(0, 15 - reportPenalty);
  score += reportScore;
  if (snapshot.upheld_reports === 0 && snapshot.open_reports === 0) {
    reasons.push("No report history");
  } else {
    reasons.push(
      `${snapshot.open_reports} open and ${snapshot.upheld_reports} resolved reports`,
    );
  }

  const verifiedAccount =
    snapshot.account_status === "active" &&
    snapshot.verified_websites > 0 &&
    snapshot.open_flags === 0 &&
    score >= 40;

  return {
    score: Math.max(0, Math.min(100, score)),
    reasons,
    verifiedAccount,
  };
}
