import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { ExtendedController } from '#modules/extended/controllers/extended.controller.js'
import { AlbumController, ArtistController, SearchController, SongController } from '#modules/index'
import { PlaylistController } from '#modules/playlists/controllers/playlist.controller.js'
import { App } from './app.js'

const execFileAsync = promisify(execFile)

const app = new App([
  new ExtendedController(),
  new SearchController(),
  new SongController(),
  new AlbumController(),
  new ArtistController(),
  new PlaylistController()
]).getApp()

app.get('/yt-audio', async (c) => {
  const id = c.req.query('id')
  if (!id || !/^[a-zA-Z0-9_-]{6,20}$/.test(id)) return c.json({ error: 'Invalid id' }, 400)
  try {
    const watchUrl = ['https://youtube.com', '/watch?v=', id].join('')
    const { stdout } = await execFileAsync(
      'yt-dlp',
      ['-f', 'bestaudio[ext=m4a]/bestaudio', '-g', '--no-warnings', watchUrl],
      { timeout: 25000 }
    )
    const url = stdout.trim().split('\n')[0]
    if (!url) return c.json({ error: 'No stream found' }, 404)
    return c.json({ url })
  } catch (e: any) {
    return c.json({ error: e?.message || 'yt-dlp failed' }, 500)
  }
})

app.get('/yt-video', async (c) => {
  const id = c.req.query('id')
  if (!id || !/^[a-zA-Z0-9_-]{6,20}$/.test(id)) return c.json({ error: 'Invalid id' }, 400)
  try {
    const watchUrl = ['https://youtube.com', '/watch?v=', id].join('')
    const { stdout } = await execFileAsync(
      'yt-dlp',
      ['-f', 'best[ext=mp4][height<=720]/best[ext=mp4]/best', '-g', '--no-warnings', watchUrl],
      { timeout: 25000 }
    )
    const url = stdout.trim().split('\n')[0]
    if (!url) return c.json({ error: 'No video found' }, 404)
    return c.json({ url })
  } catch (e: any) {
    return c.json({ error: e?.message || 'yt-dlp failed' }, 500)
  }
})

export default app
