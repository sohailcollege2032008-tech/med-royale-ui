export function sortPlayers(players) {
  return [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if ((b.correct_count ?? 0) !== (a.correct_count ?? 0))
      return (b.correct_count ?? 0) - (a.correct_count ?? 0)
    return (a.total_reaction_ms ?? 0) - (b.total_reaction_ms ?? 0)
  })
}
