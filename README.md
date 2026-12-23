# horse-around

A 100 m browser race with four independently controlled hooves. Play against three bots or host a room for two to four people.

## Run

With Node.js 22 or later, run `node server.js` and open [localhost:3000](http://localhost:3000). There are no packages to install. Set the `PORT` environment variable to use another port.

- **Race bots** starts a local race. Once the game loads, the match needs no network requests.
- **Host a lobby** creates a room with a share link and a five-character code. Guests can also choose **Create match → Join with a code**. Guests ready up, then the host starts the race.
- For a second tab on the same machine, use the localhost link. For devices on the same network, open the **Network play** address printed by the server before hosting. A localhost link on a friend's device points back to their own device.
- For internet play, run the Node server on a host all players can reach. Use a single process and keep HTTP event streams unbuffered. A static file host alone cannot run a lobby. Rooms exist in memory and disappear when everyone leaves or the server restarts.

## Race

Hold **Q** and **W** for the rear legs and **O** and **P** for the front. Each key lifts one hoof. Releasing it pushes the horse forward. Touchscreens support multiple buttons at once.

Try **Q + P**, then **W + O**. Switch about twice a second, then speed up. Lifting too many legs together can land you on your nose. The race ends when everyone finishes, 12 seconds after the winner crosses, or after 90 seconds. Unfinished horses are ranked by distance.

## Development

Run `node --test` for the gait, bot, room and network tests.

The browser and server share a fixed 60 Hz simulation in [public/race.js](public/race.js). Solo races run in the browser. Multiplayer uses input changes over HTTP and server-sent events at up to 20 updates per second, with the browser interpolating poses. The canvas renderer caches vector paths and paints the static scenery separately. Web Audio synthesizes the sounds.

[Lilita One](https://fonts.google.com/specimen/Lilita+One) and [Luckiest Guy](https://fonts.google.com/specimen/Luckiest+Guy) are bundled as Latin subsets. Their licenses are in [public/fonts](public/fonts).
