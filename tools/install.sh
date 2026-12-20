#!/usr/bin/env bash
# Copyright (c) 2026 justttapo (apolololo). All rights reserved. See LICENSE.
set -eu
file="auto-repeat.js"
source="https://raw.githubusercontent.com/apolololo/spotify-auto-repeat/main/$file"
if ! command -v spicetify > /dev/null 2>&1; then
	echo "Spicetify was not found. Install it first: https://spicetify.app"
	exit 1
fi
folder="$(spicetify path userdata)/Extensions"
mkdir -p "$folder"
curl -fsSL "$source" -o "$folder/$file"
spicetify config extensions "$file"
spicetify apply || spicetify backup apply
echo "Auto Repeat is installed. Restart Spotify if it was open."
