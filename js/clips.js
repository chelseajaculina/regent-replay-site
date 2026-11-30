export const driveUrls = id => ({ preview: `https://drive.google.com/file/d/${id}/preview`, view: `https://drive.google.com/file/d/${id}/view` });
// Only clips already uploaded and linked (driveId) are shown.
export function clipsForPlayer(clips, playerId, videoId = "") {
  const mine = clips.filter(c => c.driveId && c.playerIds.includes(playerId) && (!videoId || c.videoId === videoId));
  return { off: mine.filter(c => c.type === "OFF"), def: mine.filter(c => c.type === "DEF") };
}
