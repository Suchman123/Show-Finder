const searchInput = document.getElementById("searchInput");
const searchButton = document.getElementById("searchButton");
const searchMessage = document.getElementById("searchMessage");
const searchResults = document.getElementById("searchResults");
const genreSelect = document.getElementById("genreSelect");
const showsContainer = document.getElementById("showsContainer");
const loadingMessage = document.getElementById("loadingMessage");
const episodeSection = document.getElementById("episodeSection");
const selectedShowTitle = document.getElementById("selectedShowTitle");
const selectedShowDetails = document.getElementById("selectedShowDetails");
const seasonSelect = document.getElementById("seasonSelect");
const episodesContainer = document.getElementById("episodesContainer");
const runtimeText = document.getElementById("runtimeText");
const seasonChart = document.getElementById("seasonChart");
const chartDescription = document.getElementById("chartDescription");
const errorMessage = document.getElementById("errorMessage");
const retryButton = document.getElementById("retryButton");

let currentEpisodes = [];
let selectedShowId = null;
let lastAction = null;
let searchNumber = 0;
let genreNumber = 0;
let episodeNumber = 0;

searchButton.addEventListener("click", function() {
    const searchTerm = searchInput.value.trim();
    if (searchTerm === "") {
        searchMessage.textContent = "Please enter a show name.";
        return;
    }
    searchShows(searchTerm);
});

searchInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        searchButton.click();
    }
});

async function searchShows(searchTerm) {
    const requestNumber = ++searchNumber;

    searchMessage.textContent = "Searching...";
    searchResults.replaceChildren();
    showsContainer.replaceChildren();
    loadingMessage.textContent = "";
    episodeSection.hidden = true;
    selectedShowId = null;
    episodeNumber++;
    errorMessage.textContent = "";
    retryButton.hidden = true;

    try {
        const response = await fetch(
            `https://api.tvmaze.com/search/shows?q=${encodeURIComponent(searchTerm)}`
        );

        if (!response.ok) {
            throw new Error("Search failed");
        }

        const data = await response.json();

        if (requestNumber !== searchNumber) return;

        if (data.length === 0) {
            searchMessage.textContent = "No shows found. Try another name.";
            return;
        }

        searchMessage.textContent = "Search results:";

        const shows = data.map(function(item) {
            return item.show;
        });

        displayShows(shows, searchResults);

    } catch (error) {
        if (requestNumber !== searchNumber) return;

        searchMessage.textContent = "Could not search for shows.";

        showError("Search failed. Please try again.", function() {
            searchShows(searchTerm);
        });
    }
}

genreSelect.addEventListener("change", function() {
    exploreGenre(genreSelect.value);
});

async function exploreGenre(genre) {
    const requestNumber = ++genreNumber;

    loadingMessage.textContent = "Loading shows...";
    showsContainer.replaceChildren();
    searchResults.replaceChildren();
    searchMessage.textContent = "";
    episodeSection.hidden = true;
    selectedShowId = null;
    episodeNumber++;
    errorMessage.textContent = "";
    retryButton.hidden = true;

    try {
        const response = await fetch("https://api.tvmaze.com/shows?page=0");

        if (!response.ok) {
            throw new Error("Could not load shows");
        }

        const data = await response.json();

        if (requestNumber !== genreNumber) return;

        let filteredShows = data;

        if (genre !== "All") {
            filteredShows = data.filter(function(show) {
                return show.genres.includes(genre);
            });
        }

        loadingMessage.textContent = "";

        if (filteredShows.length === 0) {
            loadingMessage.textContent = "No shows found in this genre.";
            return;
        }

        displayShows(filteredShows.slice(0, 24), showsContainer);

    } catch (error) {
        if (requestNumber !== genreNumber) return;

        loadingMessage.textContent = "Could not load shows.";

        showError("Could not load shows. Please try again.", function() {
            exploreGenre(genre);
        });
    }
}

function displayShows(shows, container) {
    container.replaceChildren();

    shows.forEach(function(show) {
        const column = document.createElement("div");
        column.className = "col-6 col-md-4 col-lg-3";

        const card = document.createElement("div");
        card.className = "show-card";

        if (show.image && show.image.medium) {
            const image = document.createElement("img");
            image.src = show.image.medium;
            image.alt = show.name + " poster";

            image.onerror = function() {
                image.remove();
            };

            card.appendChild(image);
        } else {
            const noImage = document.createElement("div");
            noImage.className = "p-5 text-center text-secondary";
            noImage.textContent = "No Image Available";
            card.appendChild(noImage);
        }

        const body = document.createElement("div");
        body.className = "card-body";

        const title = document.createElement("h5");
        title.textContent = show.name;

        const year = document.createElement("p");
        year.className = "text-secondary small";
        year.textContent = "Premiered: " + (show.premiered || "Unknown");

        const genre = document.createElement("p");
        genre.className = "small";
        genre.textContent = "Genres: " +
            (show.genres.length ? show.genres.join(", ") : "Unknown");

        const language = document.createElement("p");
        language.className = "text-secondary small";
        language.textContent = "Language: " + (show.language || "Unknown");

        const button = document.createElement("button");
        button.className = "btn btn-primary btn-sm";
        button.textContent = "View Episodes";

        button.addEventListener("click", function() {
            getEpisodes(show);
        });

        body.append(title, year, genre, language, button);
        card.appendChild(body);
        column.appendChild(card);
        container.appendChild(column);
    });
}

async function getEpisodes(show) {
    const requestNumber = ++episodeNumber;

    selectedShowId = show.id;
    currentEpisodes = [];

    episodeSection.hidden = false;
    selectedShowTitle.textContent = show.name;

    selectedShowDetails.textContent =
        "Premiered: " + (show.premiered || "Unknown") +
        " | Language: " + (show.language || "Unknown") +
        " | Genres: " + (show.genres.join(", ") || "Unknown");

    episodesContainer.textContent = "Loading episodes...";
    seasonSelect.innerHTML = '<option value="all">All Seasons</option>';
    runtimeText.textContent = "Total Runtime: Loading...";
    seasonChart.replaceChildren();
    chartDescription.textContent = "";

    errorMessage.textContent = "";
    retryButton.hidden = true;

    episodeSection.scrollIntoView({ behavior: "smooth" });

    try {
        const response = await fetch(
            `https://api.tvmaze.com/shows/${show.id}/episodes`
        );

        if (!response.ok) {
            throw new Error("Could not load episodes");
        }

        const episodes = await response.json();

        if (requestNumber !== episodeNumber || selectedShowId !== show.id) {
            return;
        }

        currentEpisodes = episodes;

        if (episodes.length === 0) {
            episodesContainer.textContent = "No episodes available.";
            runtimeText.textContent = "Total Runtime: 0 minutes";
            return;
        }

        const seasons = [];

        episodes.forEach(function(episode) {
            if (!seasons.includes(episode.season)) {
                seasons.push(episode.season);
            }
        });

        seasons.sort(function(a, b) {
            return a - b;
        });

        seasons.forEach(function(season) {
            const option = document.createElement("option");
            option.value = season;
            option.textContent = "Season " + season;
            seasonSelect.appendChild(option);
        });

        displayEpisodes();
        updateChart();

    } catch (error) {
        if (requestNumber !== episodeNumber || selectedShowId !== show.id) {
            return;
        }

        episodesContainer.textContent = "Could not load episodes.";

        showError("Could not load episodes. Please try again.", function() {
            getEpisodes(show);
        });
    }
}

function displayEpisodes() {
    const selectedSeason = seasonSelect.value;

    let filteredEpisodes = currentEpisodes;

    if (selectedSeason !== "all") {
        filteredEpisodes = currentEpisodes.filter(function(episode) {
            return episode.season == selectedSeason;
        });
    }

    episodesContainer.replaceChildren();

    let totalRuntime = 0;

    filteredEpisodes.forEach(function(episode) {
        const column = document.createElement("div");
        column.className = "col-md-6";

        const card = document.createElement("div");
        card.className = "episode-card";

        const title = document.createElement("h6");
        title.textContent =
            "Episode " + episode.number + ": " + episode.name;

        const details = document.createElement("p");
        details.className = "text-secondary small";

        details.textContent =
            "Season " + episode.season +
            " | Air date: " + (episode.airdate || "Unknown") +
            " | Runtime: " + (episode.runtime ?? "Unknown") + " minutes";

        const summary = document.createElement("p");
        summary.className = "small";

        if (episode.summary) {
            const temporaryElement = document.createElement("div");
            temporaryElement.innerHTML = episode.summary;
            summary.textContent = temporaryElement.textContent;
        } else {
            summary.textContent = "No description available.";
        }

        if (Number.isFinite(episode.runtime) && episode.runtime > 0) {
            totalRuntime += episode.runtime;
        }

        card.append(title, details, summary);
        column.appendChild(card);
        episodesContainer.appendChild(column);
    });

    if (filteredEpisodes.length === 0) {
        episodesContainer.textContent = "No episodes in this season.";
    }

    const hours = Math.floor(totalRuntime / 60);
    const minutes = totalRuntime % 60;

    runtimeText.textContent =
        "Total Runtime: " + totalRuntime +
        " minutes (" + hours + " hours and " + minutes + " minutes)";
}

seasonSelect.addEventListener("change", function() {
    displayEpisodes();
});

function updateChart() {
    const seasonCounts = {};

    currentEpisodes.forEach(function(episode) {
        const season = episode.season;

        if (!seasonCounts[season]) {
            seasonCounts[season] = 0;
        }

        seasonCounts[season]++;
    });

    seasonChart.replaceChildren();

    const seasons = Object.keys(seasonCounts).sort(function(a, b) {
        return Number(a) - Number(b);
    });

    const maxEpisodes = Math.max(...Object.values(seasonCounts), 1);

    seasons.forEach(function(season) {
        const count = seasonCounts[season];
        const bar = document.createElement("div");
        bar.className = "chart-bar";
        bar.style.height = (count / maxEpisodes * 130) + "px";
        const number = document.createElement("strong");
        number.textContent = count;

        const label = document.createElement("span");
        label.textContent = "Season " + season;

        bar.append(number, label);
        seasonChart.appendChild(bar);
    });

    chartDescription.textContent =
        "Episodes per season: " +
        seasons.map(function(season) {
            return "Season " + season + " has " +
                seasonCounts[season] + " episodes";
        }).join("; ") + ".";
}

function showError(message, retryFunction) {
    errorMessage.textContent = message;
    retryButton.hidden = false;
    lastAction = retryFunction;
}

retryButton.addEventListener("click", function() {
    if (lastAction) {
        errorMessage.textContent = "";
        retryButton.hidden = true;
        lastAction();
    }
});
document.addEventListener("DOMContentLoaded",exploreGenre("All"));