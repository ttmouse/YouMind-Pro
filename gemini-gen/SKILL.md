---
name: gemini-gen
description: Generates images using Google's Gemini model via a local proxy. Use this skill when the user asks to generate images using Gemini, "Nano Banana Pro", or mentions the specific local proxy setup.
---

# Gemini Image Generator

This skill generates images using Google's Gemini model through a local proxy server. It utilizes a Python script that interacts with the `google-generativeai` library.

## Usage

To generate an image, execute the python script located in the `scripts` directory.

### Prerequisites

The environment must have the `google-generativeai` library installed:
```bash
pip install google-generativeai
```

### Command

```bash
python {script_path} "Your image prompt here" [--output filename.png]
```

- `prompt`: A text description of the image you want to generate.
- `--output` (optional): Specify the output filename. If not provided, a timestamped filename will be generated.

### Examples

Generate an image of a cyberpunk city:
```bash
python {script_path} "A cyberpunk city in the rain, neon lights"
```

Generate an image and save it to a specific file:
```bash
python {script_path} "A cute robot holding a flower" --output robot.png
```

## Troubleshooting

- If the script fails with an import error, ensure `google-generativeai` is installed.
- If the connection fails, ensure the local proxy at `http://127.0.0.1:8045` is running.
- If the API key is invalid, check the script or set the `GEMINI_API_KEY` environment variable.
