# OwnWords browser edition

This directory builds the browser editor and the evidence page from the same source. It reuses the controller, validator, timing model and statistical weights from [the desktop project](../second_pass/ownwords). The native launcher remains separate.

[Open the editor](https://ownwords-2b.afloatdolphin9.chatgpt.site/) · [Run the model](https://ownwords-2b.afloatdolphin9.chatgpt.site/?try=model) · [Executed Kaggle notebook](https://www.kaggle.com/code/divach0110/ownwords-2b-reproducible-inference) · [Download the editor and evidence](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip)

## Run locally

With Node 24, npm and Python 3 installed, run these commands from the repository root.

```sh
cd browser
npm ci
npm run build
npm test
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the local editor](http://127.0.0.1:8080/). The local predictor works without model weights. The evidence download points to the published archive unless you place OwnWords-Judges-v6.2.zip in dist before building.

For live inference, open [the typo example](http://127.0.0.1:8080/?try=model) and choose **Load model**. The browser fetches the pinned 1.29 GB GGUF or accepts a local copy. Use a desktop with several GB free. A verified copy can be cached on request. Unload the model before removing the saved copy. The inference runtime runs locally. The demo does not transmit drafts to a model server.

## Code map

- [page.html](page.html) contains the interface, guided examples and aggregate charts. [build.cjs](build.cjs) inserts the editor bundle, compiles the reader and copies the WASM and notices.
- [editor.cjs](editor.cjs) handles input, review and switch scanning. The build appends [automatic.js](automatic.js) in the same scope. It schedules work after 850 ms of inactivity, keeps one inference in flight and checks the draft again before showing or accepting a result.
- [runtime.js](runtime.js) pins and verifies the weights before loading wllama. [local-policy.cjs](local-policy.cjs) and [words.cjs](words.cjs) implement continuous suggestions and spelling distance. The SCOWL-derived dictionary includes [its license](SCOWL.txt).
- [test.cjs](test.cjs) uses a simulated delayed model. [prediction.test.cjs](prediction.test.cjs) checks the built local predictor and locked text. Neither runs the neural benchmark.
- [Verification notebook](OwnWords-Verification.ipynb) checks aggregate arithmetic and can verify the published model hash with a Kaggle input. The [evidence kit](https://ownwords-2b.afloatdolphin9.chatgpt.site/OwnWords-Judges-v6.2.zip) includes the local replay scripts, aggregate results, trial reports and instructions.
