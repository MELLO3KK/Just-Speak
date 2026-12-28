# Just Speak

A modern, elegant web application for practicing speaking skills through interactive exercises with speech recognition and accuracy scoring.

## Features

- **Starter sets**: Begin with everyday conversation, café orders, or travel
- **JSON Import**: Upload custom practice questions and answers via JSON file
- **Typing mode**: Practice without microphone access
- **Speech Recognition**: Browser-based Web Speech API transcribes your spoken answers
- **Text-to-Speech**: Listen to questions and expected answers using browser TTS
- **Accuracy Scoring**: Real-time feedback using Levenshtein distance algorithm
- **Progress Tracking**: Visual progress bar shows advancement through questions
- **Retry Mechanism**: Practice until you achieve 80% or higher accuracy
- **Keyboard Shortcuts**: Press Space to start or stop speech recognition
- **Responsive Design**: Works beautifully on desktop and mobile browsers
- **Modern UI**: Clean, aesthetic design with smooth animations and accessibility support

## Project Structure

```
/workspace/
├── app.py                 # Flask backend application
├── requirements.txt       # Python dependencies
├── README.md             # This file
├── templates/
│   └── index.html        # Main HTML template
└── static/
    ├── art/               # Original SVG illustrations
    ├── fonts/             # Local DM Sans font and license
    ├── css/
    │   └── styles.css    # Application styles
    └── js/
        └── app.js        # Frontend JavaScript
```

## Prerequisites

- Python 3.10 or higher
- A modern web browser with Web Speech API support (Chrome or Edge recommended)
- Microphone access for speech recognition

## Installation

1. Navigate to the project directory:
   ```bash
   cd /workspace
   ```

2. Create a virtual environment (recommended):
   ```bash
   python -m venv venv
   ```

3. Activate the virtual environment:
   - On Windows:
     ```bash
     venv\Scripts\activate
     ```
   - On macOS/Linux:
     ```bash
     source venv/bin/activate
     ```

4. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Running the Application

1. Start the Flask server:
   ```bash
   python app.py
   ```

2. Open your web browser and navigate to:
   ```
   http://localhost:5000
   ```

## How to Use the App

### Importing Questions

1. Choose **View format** to see and download an example.
2. Select **Import JSON** or drop a JSON file onto the introduction panel.
3. A valid file opens the first question immediately. If the file is invalid, the panel shows an error.

### Practicing

1. Pick a starter set or import a file.
2. Read the question and target answer. Select **Hide** to practice from memory.
3. Select **Start speaking** or press Space. Say the target answer, then pause, select **Stop**, or press Space again.
4. To practice without a microphone, select **Type instead**, enter your answer and select **Check answer**. This mode opens automatically when speech recognition is unavailable.
5. Review your answer and score. If you score below 80%, try again. Otherwise, select **Next question** or **Finish practice**.

### Text-to-Speech

- Select the speaker beside the question or answer to hear it. Select it again to stop.
- Use the settings button to adjust playback speed, automatically read questions aloud, or hide target answers by default.

### Completing Practice

- The completion screen shows your average score across passing attempts.
- Select **Practice again** to restart or **Choose another set** to return home.

## JSON Format

Your JSON file must be an array of objects, each containing `question` and `answer` fields:

```json
[
  {
    "question": "What is your name?",
    "answer": "My name is John."
  },
  {
    "question": "Where do you live?",
    "answer": "I live in Bangkok."
  },
  {
    "question": "What do you do for work?",
    "answer": "I am a software developer."
  }
]
```

### Validation Rules

- The root element must be a non-empty array
- Each item must be an object
- Each item must have:
  - `question`: non-empty string
  - `answer`: non-empty string

## Browser Support

### Speech Recognition

- **Best Support**: Google Chrome, Microsoft Edge
- **Limited Support**: Safari, Firefox (may require flags or extensions)
- **No Support**: Internet Explorer

### Text-to-Speech

- Supported in most modern browsers including Chrome, Edge, Firefox, and Safari

### Important Notes

1. **Microphone Access**: The browser will request microphone permission on first use. You must allow access for speech recognition to work.

2. **Localhost Requirement**: For security reasons, microphone access typically requires either:
   - `localhost` (which this app uses)
   - HTTPS connection

3. **Internet Connection**: Some browsers may require an internet connection for the Web Speech API to function, as speech recognition may use cloud services.

4. **Chrome/Edge Recommended**: For the best experience, use Google Chrome or Microsoft Edge, which have the most complete Web Speech API implementations.

## Troubleshooting

### Speech Recognition Not Working

1. **Check Browser Compatibility**: Ensure you're using Chrome or Edge
2. **Allow Microphone Access**: Check browser permissions and allow microphone access
3. **Check Internet Connection**: Some browsers need internet for speech recognition
4. **Refresh the Page**: Sometimes the speech API needs a page refresh to initialize properly

### "No Speech Detected" Error

1. Speak more clearly and loudly
2. Check that your microphone is working in other applications
3. Ensure no other application has exclusive use of the microphone

### "Microphone Permission Denied"

1. Click the lock icon in the browser's address bar
2. Change microphone permission to "Allow"
3. Refresh the page

### Text-to-Speech Not Working

1. Check browser compatibility
2. Ensure your system volume is not muted
3. Try a different browser if issues persist

### JSON Import Fails

1. Verify your JSON is valid using a JSON validator
2. Ensure the root element is an array `[...]`
3. Check that each item has both `question` and `answer` fields
4. Make sure strings are properly quoted

## Accuracy Calculation

The app calculates accuracy using the Levenshtein distance algorithm:

1. Both spoken and expected answers are normalized (trimmed and lowercased)
2. Levenshtein distance counts the minimum edits needed to transform one string to another
3. Similarity is calculated as: `((maxLength - distance) / maxLength) * 100`
4. Result is rounded to one decimal place
5. **Pass threshold**: 80% or higher

## Accessibility

This app includes several accessibility features:

- Keyboard navigation support
- Visible focus states
- ARIA labels and roles
- Screen reader announcements
- High contrast mode support
- Reduced motion support for users who prefer minimal animations

## Design Features

- Locally hosted DM Sans font
- Smooth, subtle animations
- Soft shadows and rounded corners
- Illustrated practice sets
- Responsive layout for all screen sizes
- Touch-friendly interface
- Calm color palette for extended practice sessions

## License

This project is provided as-is for educational purposes.

## Credits

Built with:
- Flask (Python web framework)
- Web Speech API (Browser speech recognition)
- Speech Synthesis API (Browser text-to-speech)
- DM Sans ([SIL Open Font License](static/fonts/dm-sans-license.txt))
