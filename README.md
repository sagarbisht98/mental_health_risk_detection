# Mansik Santulan Score

A responsive, educational wellness reflection website built around the project’s existing questionnaire and trained machine-learning model. The app returns the model’s estimated score from 0 to 10. It is not a clinical assessment, does not diagnose a condition, and does not store assessment responses.

## What’s included

- A polished landing page with project information and a short “how it works” section.
- The original twelve questionnaire fields, with matching client and server validation.
- A FastAPI endpoint that passes the original feature names and order into the supplied model.
- A result view that displays the actual model output without adding score bands or invented advice.
- A responsive layout for desktop and mobile, keyboard-friendly controls, and reduced-motion support.

## Technology

- Python 3.12
- FastAPI and Uvicorn
- Pydantic request validation
- pandas and joblib
- scikit-learn 1.9.0 (pinned to match the supplied model)
- HTML, CSS, and vanilla JavaScript

## Project structure

```text
Mansik-Santulan/
├── main.py                                  # API, input validation, model prediction
├── Mental_Health_Model.pkl                  # Supplied trained model
├── Student Social Media And Mental Health Impact.csv
├── requirements.txt
├── run_windows.bat
└── frontend/
    ├── index.html                           # Landing page and questionnaire
    ├── style.css                            # Design system and responsive styles
    └── script.js                            # Validation, API call, and result view
```

## Run on Windows

1. Install Python 3.12 from [python.org](https://www.python.org/downloads/). During setup, enable **Add Python to PATH**.
2. Extract the project folder to a location you can write to.
3. Open the extracted `Mansik-Santulan` folder in VS Code.
4. In VS Code, choose **Terminal → New Terminal**.
5. Create and activate a virtual environment:

   ```powershell
   py -3.12 -m venv .venv
   .venv\Scripts\Activate.ps1
   ```

   If PowerShell blocks activation, use Command Prompt in the VS Code terminal instead:

   ```bat
   .venv\Scripts\activate.bat
   ```

6. Install dependencies:

   ```powershell
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

7. Start the local server:

   ```powershell
   uvicorn main:app --host 127.0.0.1 --port 8000 --reload
   ```

8. Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser. Keep the terminal open while using the app.

The included `run_windows.bat` can create the virtual environment, install dependencies, and start the server for you. Run it from File Explorer or a Command Prompt window.

## Useful local URLs

- Website: `http://127.0.0.1:8000`
- API health check: `http://127.0.0.1:8000/api/health`
- Interactive API docs: `http://127.0.0.1:8000/docs`

The frontend calls the API on the same origin, so you do not need a separate frontend server or CORS configuration.

## Model and privacy notes

- `main.py` loads the supplied model once when the server starts. Keep `Mental_Health_Model.pkl` beside `main.py`.
- The prediction uses the existing model with the original feature names and order. Countries outside the model’s listed groups are passed as `Other`, as in the original backend.
- The server does not write submitted answers or results to a database or file. The API processes the submitted values to return the prediction.
- The score is an estimate from a trained model and the supplied dataset. It may be inaccurate and is not a diagnosis, clinical guidance, or a complete measure of a person’s wellbeing.
- The model file is a Python pickle/joblib artifact. Only load it from a source you trust.

## Troubleshooting

**`py` or `python` is not recognized**  
Install Python 3.12 and reopen VS Code so the updated PATH is available. Confirm with `py -3.12 --version`.

**The model cannot be loaded or prediction fails**  
Activate the project virtual environment and install dependencies with `pip install -r requirements.txt`. The model was supplied with a scikit-learn version requirement of 1.9.0; keep that pin unless you intentionally retrain or validate the model with another version.

**The page does not load or the API is unreachable**  
Make sure Uvicorn is still running in the terminal. Check `http://127.0.0.1:8000/api/health`; restart the server if needed.

**The port is already in use**  
Stop the other server using port 8000, or start this app on another port, for example `uvicorn main:app --host 127.0.0.1 --port 8001 --reload`, then open `http://127.0.0.1:8001`.

**The page still shows an older design**  
Refresh the browser with `Ctrl+F5` to reload the local CSS and JavaScript.
