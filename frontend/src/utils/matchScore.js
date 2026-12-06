export const MATCH_SCORE_BANDS = [
  { label: 'Good', range: '70-100%', color: '#16a36a', minimum: 70 },
  { label: 'Medium', range: '50-69%', color: '#d9911b', minimum: 50 },
  { label: 'Low', range: '<50%', color: '#e15a6a', minimum: 0 },
]

export function getMatchScoreBand(score) {
  const numericScore = Math.round(Number(score))
  return MATCH_SCORE_BANDS.find(band => numericScore >= band.minimum) || MATCH_SCORE_BANDS[2]
}
