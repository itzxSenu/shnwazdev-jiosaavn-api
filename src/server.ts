import { spawn } from 'node:child_process'
import { ExtendedController } from '#modules/extended/controllers/extended.controller.js'
import { AlbumController, ArtistController, SearchController, SongController } from '#modules/index'
import { PlaylistController } from '#modules/playlists/controllers/playlist.controller.js'
import { App } from './app.js'

const app = new App([
  new ExtendedController(),
  new SearchController(),
  new SongController(),
  new AlbumController(),
  new ArtistController(),
  new PlaylistController()
]).getApp()

function streamYtDlp(id: string, format: string, contentType: string): Response {
  const proc = spawn('yt-dlp', ['-f', format, '-o', '-', '--no-warnings', '--no-playlist', '--', id])

  const stream = new ReadableStream({
    start(controller) {
      proc.stdout.on('data', (chunk) => controller.enqueue(new Uint8Array(chunk)))
      proc.stdout.on('end', () => controller.close())
      proc.stderr.on('data', () => {})
      proc.on('error', (err) => controller.error(err))
    },
    cancel() {
      proc.kill('SIGKILL')
    }
  })

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': contentType,
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    }
  })
}

app.get('/yt-audio', (c) => {
  const id = c.req.query('id')
  if (!id || !/^[a-zA-Z0-9_-]{6,20}$/.test(id)) return c.json({ error: 'Invalid id' }, 400)
  return streamYtDlp(id, 'bestaudio[ext=m4a]/bestaudio', 'audio/mp4')
})

app.get('/yt-video', (c) => {
  const id = c.req.query('id')
  if (!id || !/^[a-zA-Z0-9_-]{6,20}$/.test(id)) return c.json({ error: 'Invalid id' }, 400)
  return streamYtDlp(id, 'best[ext=mp4][height<=720]/best[ext=mp4]/best', 'video/mp4')
})

export default app
