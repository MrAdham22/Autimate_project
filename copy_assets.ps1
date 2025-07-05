$sourceDir = "routin_source_code/app/src/main/res"
$targetDir = "src/games/RoutineGame/assets"

# Create target directory if it doesn't exist
New-Item -ItemType Directory -Force -Path $targetDir

# Copy images
Copy-Item "$sourceDir/drawable-hdpi/*.PNG" $targetDir -Force
Copy-Item "$sourceDir/drawable-hdpi/*.webp" $targetDir -Force

# Copy audio files
Copy-Item "$sourceDir/raw/*.mp3" $targetDir -Force 