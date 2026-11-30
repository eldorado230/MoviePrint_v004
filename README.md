![MoviePrint](resources/icons/128x128.png)

Website - [https://movieprint.org/](https://movieprint.org/)

>[!IMPORTANT]
>_Please note that MoviePrint is no longer under development. You can still download it or reach out to me, but I don't have the time to make any updates. Sorry._

A tool which lets you create screenshots of entire movies in an instant.
<br/>

* CUSTOMISE LOOK - Set a custom grid, adjust file and frame specific data, margins etc. to create a custom look for your MoviePrints.
* SET IN AND OUT POINTS - Define custom In and Out Points for your MoviePrint if you only want to use a section of the movie.
* INSERT AND MOVE THUMBS - Easily insert thumbs and move them around via drag and drop.
* SELECT FRAMES - Scrub through the movie with ease and select frames for every single thumb individually.
* SAVE THUMBS - Easily save individual thumbs or save all thumbs of a MoviePrint at once.
* BATCH CREATE - Automatically create MoviePrints from all your movies.
* SHOT DETECTION - Scan the movie with a simple shot detection to get more interesting MoviePrints.
* TIMELINE VIEW - Change to timeline view where every thumb is as wide as the shot is long.
* EMBED MOVIEPRINT DATA - Embed the data of the chosen thumbs to reedit your MoviePrint at a later stage.

MoviePrint is using openCV as the roadmap includes utilising computer vision algorithms.


### Fork maintenance — experimental upstream fixes

This branch addresses reports from the original MoviePrint issue tracker. The desktop changes require a packaged application smoke test before release.

* Window size, position and maximised state are retained; `--maximized` can be supplied as an explicit startup argument.
* Opening a supported local video via the operating system/command line appends it to the active MoviePrint instance.
* The movie menu has a **Replace on drop** toggle (off by default); Alt on a real drop also requests replacement. File-picker and operating-system imports still append. A successful save displays a notification.
* Long header titles fit a single line. The existing custom filename setting accepts `[MN]` to omit the default MoviePrint suffix.

#### FFmpeg compatibility copy (issue #58)

Install a current FFmpeg and FFprobe with libx264 and zscale/tonemap support on PATH (or set FFMPEG_PATH and FFPROBE_PATH to the respective executables). From the repository directory:

```sh
node scripts/prepare-video.cjs "input.mkv" "input-compatible.mp4"
```

Import the new MP4 into MoviePrint. Tagged PQ/HLG HDR sources are tone-mapped to BT.709 SDR; other inputs are converted to 8-bit H.264 without HDR tone mapping. The original remains untouched. The converter is a workaround for the legacy native decoder, not native HDR support. Untagged HDR, Dolby Vision and real-world decoder compatibility need further testing.

#### Experimental animated collage export (issue #49)

Export an interval sheet as JSON from MoviePrint, then run:

```sh
node scripts/animated-collage.cjs "sheet.json" "collage.gif" --animate 1,6 --span 1 --seconds 3
```

Cell indices are one-based, in row-major order. Unselected cells remain still. Each `--span` index is the top-left of a 2×2 block; the other three cells are omitted from that output. Choose MP4, WebM, APNG, WebP or GIF by the extension. Animated image outputs loop; video outputs rely on the player for looping. The optional `--source` overrides the movie path, and `--width` and `--height` set even cell dimensions (default 320×180). Duration is 3, 4 or 5 seconds.

This standalone prototype requires modern FFmpeg/FFprobe and supports untransformed, constant-frame-rate interval sheets of at most 36 cells. It does not reproduce the app's decorative header, timeline or settings, and is not yet integrated into the graphical editor. Near the end of a source the last decoded frame is held. Neither script overwrites existing outputs.

#### Validation and remaining work

Run the dependency-free desktop logic checks with:

```sh
node test/desktopIntegration.test.cjs
```

The committed helper passed 21 logic checks in an isolated JavaScript environment (file-system operations mocked there). The two media scripts were tested with FFmpeg 7.1.5 on synthetic sources: 4K PQ and HLG conversions, SDR conversion, refusal to overwrite, and five 3-second 12-fps collage exports with a mixed static/animated 2×2 layout. These tests are not a replacement for desktop, codec or platform acceptance tests.

Apple Silicon (#31) and Linux AppImage releases (#5) remain open. Electron 7.1.11, OpenCV4NodeJS, TensorFlow.js native bindings and better-sqlite3 require a coordinated native dependency/build migration. Do not advertise a native macOS or Linux binary until a reproducible build and runtime smoke test pass. No binary has been built for this branch.

### Privacy
MoviePrint does not collect any data. All work including detection is done in the app itself (Note: It currently connets on startup to fonts.googleapis.com due to a dependency to semantic ui a ui framework.)

### Please give feedback
As **we are not collecting any data** from you, **we are dependent on you talking to us**. If you have a minute, we would very much appreciate if you tell us

* how you found out about MoviePrint
* how you use the software
* what you use MoviePrint images for
* what you like, what you dislike
* and anything else you think we should know to make a better product

You can use [this form](http://movieprint.org/contact-us/) or the `Contact us` button in the app.

---
### Download Mac and Windows releases
https://github.com/fakob/MoviePrint_v004/releases

old version (2014)
http://www.fakob.com/2014/movieprint-an-osx-tool/

### Build it yourself

<details>
  
<summary>Details</summary>

MoviePrint_v004 is based on [electron-react-boilerplate](https://github.com/chentsulin/electron-react-boilerplate)

#### For development

* The app was tested on Mac OSX and Windows. Running and building it on other platforms might require additional changes to the code. Especially when it comes to linking and packaging the libraries.
* For other details check [electron-react-boilerplate](https://github.com/chentsulin/electron-react-boilerplate) documentation

##### Mac setup

1. clone the repo via git: `git clone --depth=1 https://github.com/fakob/MoviePrint_v004.git MoviePrint_v004`
2. Make sure you have cmake installed `brew install cmake`
3. To have ffmpeg support in opencv4nodejs you need to have [ffmpeg](https://www.ffmpeg.org/download.html) v3.4.2 and pkg-config installed before opencv4nodejs gets built ([ffmpeg v4.x is currently not supported](https://github.com/justadudewhohacks/opencv4nodejs/issues/503))
4. Enter the folder `cd MoviePrint_v004`
5. Install dependencies with [yarn](https://yarnpkg.com/en/) by running the command `yarn`

##### Windows setup

These instructions should work, if you run into errors maybe [look here](https://github.com/fakob/MoviePrint_v004/issues/1#issuecomment-449582453) and comment.

1. `git clone --depth=1 https://github.com/fakob/MoviePrint_v004.git MoviePrint_v004`
2. Install [CMake](https://cmake.org/download/) (v3.13.2 works), choose "add to PATH" option during installation
3. Make sure you have [yarn](https://yarnpkg.com/en/) (v1.12.3 works) installed
4. To have ffmpeg support in opencv4nodejs you need to have [ffmpeg](https://www.ffmpeg.org/download.html) installed (v3.4.2 works, v4.1 should too)
5. We'll need [opencv4nodejs](https://github.com/justadudewhohacks/opencv4nodejs#on-windows) to work which requires `npm install --global windows-build-tools`
6. We need [better-sqlite3](https://github.com/JoshuaWise/better-sqlite3/issues/126) to work which additionally requires VC++ 2015.3 v14.00(v140) toolset for desktop
   - Start Visual Studio Installer
   - Modify Visual Studio Build Tools 2017
   - Click on Individual components
   - Tick VC++ 2015.3 v14.00 (v140) toolset for desktop
   - Click on Modify/Install
7. Make sure you have [python 2](https://www.python.org/downloads/) (_not 3_) installed (v2.7.15 works), test by running `python --version`
8. Run the command `yarn` (this may take 10+ minutes and may automatically download supporting libraries from Microsoft). If this process errors out, try to debug.

The rest of the instructions are the same for Mac and Windows:

##### First time

```bash
$ yarn includeInDist
```
##### Run

```bash
$ yarn dev
```

##### Packaging

To package the app for your local platform:

```bash
$ yarn package
```

</details>

## License
MIT © [fakob](https://github.com/fakob)

---
## Alternative Implementations

### PyMoviePrint (Python)
A feature rich Python port of MoviePrint created by [@eldorado230](https://github.com/eldorado230), offering both CLI and GUI interfaces with additional features like shot detection and face recognition.

🔗 **Repository:** [eldorado230/PyMoviePrint](https://github.com/eldorado230/PyMoviePrint)

**Key Features:**
- Command-line and Tkinter GUI interfaces
- Shot-based frame extraction using PySceneDetect
- Timeline view with proportional shot durations
- Batch processing and metadata export
- Face detection and thumbnail transformations

*Note: This is a community-maintained project separate from the main MoviePrint codebase.*
