import Groq from 'groq-sdk'

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
  dangerouslyAllowBrowser: true
})

export const getRecommendations = async (tracks, audioParams = {}) => {
  try {
    const selectedTracks = [...tracks]
      .sort(() => Math.random() - 0.5)
      .slice(0, 10)

    const trackList = selectedTracks
      .map(item => `"${item.track.name}" by ${item.track.artists.map(a => a.name).join(', ')}`)
      .join('\n')

    const descriptors = []
    if (audioParams.energy && audioParams.energy !== 'cualquiera') descriptors.push(`energy level: ${audioParams.energy}`)
    if (audioParams.mood && audioParams.mood !== 'cualquiera') descriptors.push(`mood: ${audioParams.mood}`)
    if (audioParams.danceability && audioParams.danceability !== 'cualquiera') descriptors.push(`danceability: ${audioParams.danceability}`)
    if (audioParams.acousticness && audioParams.acousticness !== 'cualquiera') descriptors.push(`acoustic quality: ${audioParams.acousticness}`)
    if (audioParams.tempo && audioParams.tempo !== 'cualquiera') descriptors.push(`tempo: ${audioParams.tempo}`)
    if (audioParams.customPreferences?.trim()) descriptors.push(audioParams.customPreferences.trim())

    const audioDescription = descriptors.length
      ? `\n\nTarget characteristics: ${descriptors.join(', ')}.`
      : ''

    // Seed aleatorio para forzar variedad entre llamadas
    const seed = Math.floor(Math.random() * 10000)

    const prompt = `You are a world-class music curator with deep knowledge across all genres, decades, and cultures. Your recommendations are always surprising, specific, and musically justified — never generic or predictable.

Reference playlist (10 tracks):
${trackList}
${audioDescription}

Your task: Recommend exactly 10 tracks that a listener of this playlist would discover and love, but have likely NOT heard yet.

Rules:
- NEVER include any track from the reference list above
- Prioritize variety: mix well-known artists with hidden gems, different decades, subgenres, and regions
- Each recommendation must feel musically connected to the playlist but offer something fresh
- Avoid the most obvious/mainstream choices (e.g. if the playlist is indie rock, don't just list Radiohead and Arctic Monkeys)
- Draw from deep cuts, B-sides, international artists, or underrated albums when appropriate
- Real tracks only — no hallucinated titles or artists
- Exploration seed: ${seed} (use this to vary your selection)

Respond ONLY with a valid JSON array, no extra text:
[
  {
    "name": "exact track title",
    "artist": "exact artist name"
  }
]`

    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: 'system',
          content: 'You are an expert music curator. You always respond with valid JSON only, no additional text. Your recommendations are diverse, specific, and avoid obvious choices.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 1.1,        // más alto = más variedad
      max_completion_tokens: 2000,
      top_p: 0.95,
      frequency_penalty: 0.4  // penaliza repetir los mismos artistas
    })

    const response = chatCompletion.choices[0]?.message?.content || '[]'

    const jsonMatch = response.match(/\[[\s\S]*\]/)
    if (!jsonMatch) {
      console.error('No JSON found in response:', response)
      return []
    }

    return JSON.parse(jsonMatch[0])

  } catch (error) {
    console.error('Error getting recommendations from Groq:', error)
    return []
  }
}