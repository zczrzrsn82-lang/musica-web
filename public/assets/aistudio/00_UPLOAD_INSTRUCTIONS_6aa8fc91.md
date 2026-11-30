# Google AI Studio upload parts

Google AI Studio rejected the ZIP container, so this directory contains plain
Markdown source parts instead. Upload these files individually as text/code
files, in this order:

1. `01_ios_app_and_xcode.md`
2. `02_supabase_backend.md`
3. `03_admin_portal.md`
4. `04_build_scripts_and_tests.md`
5. `05_onboarding_and_docs.md`
6. `06_project_guidance.md`
7. `07_asset_manifest.md` when the review needs the image/video/audio inventory

Each source part contains the original files separated by explicit markers:

`===== BEGIN FILE: relative/path =====`

`===== END FILE: relative/path =====`

Tell Google AI Studio to treat every marked block as a separate original file,
and to preserve the relative path in any proposed patch. The code parts are
plain Markdown/text, so they are uploadable as code context even though the
original project contains Swift, SQL, JavaScript, Python, assets, and Xcode
metadata.

Use the full-project prompt from the previous package together with these
parts. The asset manifest lists binary files and SHA-256 values; it does not
embed binary media into the text parts.

This is the sanitized review copy. Deployment-specific values are placeholders;
do not restore real API keys, OAuth secrets, APNs keys, service-role keys, or
access tokens before uploading.
