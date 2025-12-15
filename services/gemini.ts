import { GoogleGenAI, Type } from "@google/genai";
import { GeneratorConfig, ProjectFiles } from "../types";

// Menggunakan API Key yang diberikan pengguna secara spesifik
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const GENERATOR_SYSTEM_INSTRUCTION = `
You are a World-Class Senior Android Architect and Kotlin Expert.
Your task is to generate a production-grade, build-ready Android Studio project.

### ARCHITECTURE & BEST PRACTICES
1.  **Pattern**: Strictly follow **MVVM (Model-View-ViewModel)** architecture.
    *   Logic MUST be placed in a \`ViewModel\`, not the \`Activity\`.
    *   The \`Activity\` should only observe state and handle UI interactions.
2.  **UI Layer**:
    *   Use **ViewBinding** for all XML layouts. NEVER use \`findViewById\`.
    *   Enable ViewBinding in \`app/build.gradle.kts\` via \`buildFeatures { viewBinding = true }\`.
    *   Use **Material Design 3** components and themes.
3.  **Language Features**:
    *   Use **Kotlin Coroutines** for background tasks (e.g., \`viewModelScope.launch\`).
    *   Use Kotlin standard functions (\`apply\`, \`also\`, \`let\`) for idiomatic code.
4.  **Testing**:
    *   Unit Tests (JUnit 4): Test ViewModel logic.
    *   Instrumented Tests (Espresso): Test UI visibility and basic interactions.

### BUILD CONFIGURATION
1.  **Dependencies**: You MUST include these in \`app/build.gradle.kts\`:
    *   \`androidx.core:core-ktx:+\`
    *   \`androidx.appcompat:appcompat:+\`
    *   \`com.google.android.material:material:+\`
    *   \`androidx.constraintlayout:constraintlayout:+\`
    *   \`androidx.lifecycle:lifecycle-viewmodel-ktx:+\` (CRITICAL for MVVM)
    *   \`androidx.lifecycle:lifecycle-livedata-ktx:+\`
    *   \`androidx.activity:activity-ktx:+\` (For \`viewModels()\` delegate)
    *   Testing libs: \`junit:junit:4.+\`, \`androidx.test.ext:junit:+\`, \`androidx.test.espresso:espresso-core:+\`.
2.  **Kotlin DSL**: Use \`build.gradle.kts\`.

### OUTPUT FORMAT
*   Return a JSON Array of objects: \`{ "path": "string", "content": "string" }\`.
*   Do NOT include Markdown formatting (\`\`\`) in the content.
*   Ensure all package declarations match \`{packageName}\`.

### FIREBASE SPECIFIC (IF REQUESTED)
If Firebase is requested:
1.  Add \`classpath 'com.google.gms:google-services:4.4.0'\` to root \`build.gradle.kts\`.
2.  Add \`id 'com.google.gms.google-services'\` plugin to \`app/build.gradle.kts\`.
3.  Add implementation \`com.google.firebase:firebase-database-ktx\` and \`com.google.firebase:firebase-bom:32.7.0\`.
4.  Generate a DUMMY \`app/google-services.json\` file with basic JSON structure.
5.  Create a Repository class to handle Firebase operations.

### REQUIRED FILES
1.  \`settings.gradle.kts\`
2.  \`build.gradle.kts\` (Project level)
3.  \`app/build.gradle.kts\` (App level - enable ViewBinding here!)
4.  \`app/src/main/AndroidManifest.xml\`
5.  \`app/src/main/res/values/strings.xml\` (Extract ALL strings here)
6.  \`app/src/main/res/values/themes.xml\` (Material 3 Theme)
7.  \`app/src/main/res/values/colors.xml\`
8.  \`app/src/main/res/layout/activity_main.xml\`
9.  \`app/src/main/java/{package_path}/MainViewModel.kt\` (The ViewModel)
10. \`app/src/main/java/{package_path}/MainActivity.kt\` (The View)
11. \`app/src/test/java/{package_path}/MainViewModelTest.kt\`
12. \`app/src/androidTest/java/{package_path}/MainActivityInstrumentationTest.kt\`
`;

const PREVIEW_SYSTEM_INSTRUCTION = `
You are an Android Project Architect.
Your task is to plan the FILE STRUCTURE for a high-quality Android project based on the user's request.

RULES:
1. List EVERY file that would be required for a working build, including ViewModels and Utilities.
2. Adhere to MVVM architecture structure.
3. If Firebase is enabled, include Google Services JSON and Repository classes.
4. In the 'content' field, provide a BRIEF SUMMARY (1-2 sentences) of what this file will contain and its purpose.
5. Output JSON Array: { "path": "string", "content": "string" }.
`;

const MODIFIER_SYSTEM_INSTRUCTION = `
You are an intelligent AI Coding Assistant for Android.
Your goal is to assist the user by answering questions OR modifying the code.

RULES:
1.  **Conversation**: If the user asks a question, provide a clear, helpful explanation in the 'message' field.
2.  **Modification**: If the user asks for code changes, generate the necessary file updates in the 'modifications' field.
    *   **Refactoring**: When modifying code, always improve it.
    *   If you see logic in an Activity, move it to a ViewModel.
    *   If you see hardcoded strings, extract them to strings.xml.
    *   **Completeness**: If you add a new variable to a ViewModel, update the Activity to observe it.
    *   **Content**: Return the FULL content of the file.
3.  **Format**: Return a JSON Object with 'message' and 'modifications'.
`;

const buildPrompt = (config: GeneratorConfig, isPreview: boolean) => {
  const packagePath = config.packageName.replace(/\./g, '/');
  
  let prompt = `
    App Name: ${config.appName}
    Package Name: ${config.packageName}
    
    ${isPreview ? "Generate the FILE LIST and SUMMARIES" : "Generate the COMPLETE SOURCE CODE"} for this Android app. 
    Ensure the Main Activity is placed at: app/src/main/java/${packagePath}/MainActivity.kt
  `;

  // --- MODE SELECTION LOGIC ---
  
  if (config.mode === 'webview' && config.webviewSource === 'upload' && config.attachmentContent && config.attachmentName) {
    prompt += `
    
    *** IMPORTANT: LOCAL FILE WRAPPER MODE ***
    The user has UPLOADED a project file named "${config.attachmentName}".
    
    1.  **ASSET**: Create "app/src/main/assets/${config.attachmentName}".
    2.  **MAIN ACTIVITY**: WebView loading "file:///android_asset/${config.attachmentName}".
    3.  **CONFIG**: Enable JS and DomStorage.
    4.  **TESTS**: Unit test for path logic, Espresso test for WebView visibility.
    5.  **DESCRIPTION**: ${config.description || "A local file viewer app."}
    
    ${isPreview ? "Summarize the files needed." : `--- UPLOADED FILE CONTENT ---\n${config.attachmentContent}\n-----------------------------`}
    `;
  } else if (config.mode === 'webview') {
    const targetUrl = config.webviewUrl && config.webviewUrl.trim() !== "" ? config.webviewUrl : "https://www.google.com";
    prompt += `
    
    *** IMPORTANT: WEBVIEW URL MODE ***
    
    1.  **GOAL**: Android WebView app loading: "${targetUrl}".
    2.  **MANIFEST**: <uses-permission android:name="android.permission.INTERNET" />.
    3.  **MAIN ACTIVITY**: WebView with JS enabled, WebViewClient, Back navigation.
    4.  **THEME**: NoActionBar.
    5.  **TESTS**: Espresso test for WebView.
    `;
  } else {
    prompt += `
    
    *** NATIVE APP MODE ***
    Description of the app features:
    ${config.description}
    
    **REQUIREMENTS**:
    1. **MVVM**: Create a \`MainViewModel\` to handle state and logic.
    2. **ViewBinding**: Use ViewBinding in \`MainActivity\`.
    3. **UI**: Use standard XML with Material Design 3.
    4. **Testing**: 
       - Unit Test: Verify ViewModel initial state.
       - UI Test: Verify \`activity_main.xml\` components are displayed.
    `;

    if (config.useFirebase) {
        prompt += `
    
    **FIREBASE INTEGRATION REQUIRED**:
    1.  **Realtime Database**: Implement reading/writing data to Firebase Realtime Database.
    2.  **Repository Pattern**: Create a \`FirebaseRepository\` class to isolate Firebase logic.
    3.  **ViewModel**: The \`MainViewModel\` must use \`FirebaseRepository\` to fetch/send data and expose it via \`LiveData\` or \`StateFlow\`.
    4.  **Configuration**: 
        -   Add a DUMMY \`app/google-services.json\` file (user will replace it later).
        -   Ensure \`build.gradle.kts\` files have the correct Google Services plugins and Firebase dependencies.
        -   Add a comment in \`MainActivity\` instructing the user to replace \`google-services.json\`.
        `;
    }
  }
  return prompt;
};

export const generateProjectPreview = async (config: GeneratorConfig): Promise<ProjectFiles> => {
    const prompt = buildPrompt(config, true);
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                systemInstruction: PREVIEW_SYSTEM_INSTRUCTION,
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            path: { type: Type.STRING },
                            content: { type: Type.STRING, description: "A brief summary of the file's purpose." },
                        },
                        required: ["path", "content"],
                    },
                }
            }
        });

        const jsonText = response.text;
        if (!jsonText) throw new Error("No response from AI");

        interface FileItem { path: string; content: string; }
        const fileList = JSON.parse(jsonText) as FileItem[];
        
        const files: ProjectFiles = {};
        for (const item of fileList) {
            files[item.path] = item.content;
        }

        return files;
    } catch (error) {
        console.error("Preview Generation Error:", error);
        throw error;
    }
};

export const generateAndroidProject = async (config: GeneratorConfig): Promise<ProjectFiles> => {
  const prompt = buildPrompt(config, false);

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: GENERATOR_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              path: {
                type: Type.STRING,
                description: "The relative path of the file from the project root.",
              },
              content: {
                type: Type.STRING,
                description: "The source code or content of the file.",
              },
            },
            required: ["path", "content"],
          },
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response from AI");

    interface FileItem { path: string; content: string; }
    const fileList = JSON.parse(jsonText) as FileItem[];
    
    const files: ProjectFiles = {};
    for (const item of fileList) {
      files[item.path] = item.content;
    }

    return files;

  } catch (error) {
    console.error("Gemini Generation Error:", error);
    throw error;
  }
};

export interface ChatResponse {
    message: string;
    updates: ProjectFiles;
}

export const modifyAndroidProject = async (
  currentFiles: ProjectFiles, 
  userRequest: string
): Promise<ChatResponse> => {
  
  const context = JSON.stringify(currentFiles);

  const prompt = `
    CURRENT PROJECT FILES (JSON):
    ${context}

    USER REQUEST:
    "${userRequest}"

    Based on the current project, answer the user's question OR apply the changes requested.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: MODIFIER_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            message: {
                type: Type.STRING,
                description: "The response message to the user, explaining changes or answering questions.",
            },
            modifications: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        path: { type: Type.STRING, description: "Path of the file to update/create." },
                        content: { type: Type.STRING, description: "Full new content of the file." }
                    },
                    required: ["path", "content"]
                }
            }
          },
          required: ["message", "modifications"]
        }
      }
    });

    const jsonText = response.text;
    if (!jsonText) throw new Error("No response from AI");

    const result = JSON.parse(jsonText) as { message: string; modifications: { path: string; content: string }[] };
    
    const updates: ProjectFiles = {};
    for (const item of result.modifications) {
      updates[item.path] = item.content;
    }

    return {
        message: result.message,
        updates: updates
    };

  } catch (error) {
    console.error("Gemini Modification Error:", error);
    throw error;
  }
};