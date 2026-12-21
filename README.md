# DevPulse

[Open the sample dashboard](https://anassbtr.github.io/DevPulse/#demo)

Watch CPU, memory, storage, GPU and network activity in a local dashboard with rolling charts and two themes.

![DevPulse preview](preview.png)

## Start

With Node.js 22 or newer, run `npm start` in this directory and open http://127.0.0.1:8080. The app has no npm runtime dependencies.

## Reading the charts

The server samples total CPU time once a second. Memory is physical RAM in use. Storage measures the volume containing the project. GPU uses the first NVIDIA device reported by nvidia-smi. Combined network throughput uses Windows PowerShell adapter counters or Linux /proc/net/dev. These slower sensors refresh separately. A dash means the reading is warming up or unsupported.

Choose Sample data for a simulated history like the screenshot. You can also open index.html directly to try it offline. The live endpoint binds to loopback and returns aggregate metrics only.

## Browser tests

Run `npm install` and then `npm test`. The suite starts an isolated local server and uses Playwright Core with Microsoft Edge. Set the `BROWSER_PATH` environment variable to your Chromium executable to use another installation. Set `CAPTURE=1` to regenerate the preview.
