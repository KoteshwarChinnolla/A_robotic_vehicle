const API = "http://127.0.0.1:5000/";
// const API ="http://localhost:5000/";
// const API = "http://192.168.6.136:5000/";

const baseUrl = window.location.origin + "/";
console.log("baseUrl" + baseUrl)


const images = {
    "house": "/ui/images/home_architecture.jpg",
    "Company": "/ui/images/architecture_home.png"
};

let maze = []; // Store maze globally
let baseMaze = [];
const canvas = document.getElementById("mazeCanvas");
const ctx = canvas ? canvas.getContext("2d") : null;
let Thread_id = generateUniqueId();
let currentPosition = [5, 5];
let destination = null;
let path = [];
let obstacleMode = false;
let isPaintingObstacles = false;
let routeGeneration = 0;
let vehicleMovement = Promise.resolve();

function expandInput() {
    document.querySelector(".chat-input").classList.add("expanded");
}

function shrinkInput() {
    document.querySelector(".chat-input").classList.remove("expanded");
}

function generateUniqueId() {
    return 'id-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
}


function speak(text) {
    const utterance = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(utterance);
    }

    
fetch(API + "getLastPath")
  .then(response => response.json())
  .then(data => {
    const position = data.lastPosition.split(" ").map(Number);
    if (position.length === 2 && position.every(Number.isFinite)) {
        currentPosition = position;
        path.push(currentPosition.slice());
        if (maze.length) drawMaze(maze);
    }
  })
  .catch(error => console.error("Error loading JSON:", error));

  console.log(path);

function openPopup() {
    const grid = document.getElementById("imageGrid");
    grid.innerHTML = "";
    for (let name in images) {
        let img = document.createElement("img");
        image_path = images[name];
        img.src = image_path.replace(API, "");
        img.alt = name;
        img.onclick = (e) => {
            e.stopPropagation();
            selectImage(name, image_path.replace(API, ""));
        };
        grid.appendChild(img);
    }
    document.getElementById("popup").style.display = "block";
}

function closePopup() {
    document.getElementById("popup").style.display = "none";
}

function selectImage(name, path) {
    let select_button=document.getElementById("selectImage");
    select_button.style.display = "none";
    document.getElementById("selectedText").innerText = name.toUpperCase();
    document.getElementById("selectedText").style.fontSize = "2rem";
    document.getElementById("selectedText").style.color = "#2980b9";
    let img = document.getElementById("selectedImage");
    img.src = path;
    img.style.display = "block";
    document.getElementById("proceedBtn").style.display = "inline-block";
    closePopup();
}

function proceed() {
    let img = document.getElementById("selectedImage");
    let canvas = document.getElementById("mazeCanvas");
    let proceedBtn = document.getElementById("proceedBtn");
    let chatInput = document.getElementById("chatInput");
    const outputDiv = document.getElementById("out-put-test");
    let chatInput_2 = document.getElementById("chatInput_2");
    let container = document.getElementById("container");
    container.style.display = "none";
    document.getElementById("mapControls").style.display = "flex";
    chatInput_2.style.display = "none";
    outputDiv.style.display = "block";
    proceedBtn.style.display = "none";
    chatInput.style.display = "flex";

    // Hide the selected image and show the canvas
    img.style.display = "none";
    canvas.style.display = "block";
    fetch(API + "plot_maze", {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ image_link: (img.src).replace(API+"ui", "static") }) // Pass image src
    })
    .then(response => response.json())
    .then(data => {
        console.log(data);
        baseMaze = data.maze.map(row => row.slice());
        maze = data.maze.map(row => row.slice());
        drawMaze(maze);
    })
    .catch(error => {
        console.error("Error fetching maze data:", error);
    });

    // if (img.src) {
    //     alert("Proceeding with image: " + img.src);
    // } else {
    //     alert("No image selected. Please select an image first.");
    // }
}

function drawMaze(maze) {
    if (!ctx || !maze.length || !maze[0].length) return;
    const rows = maze.length;
    const cols = maze[0].length;
    const cellWidth = canvas.width / cols;
    const cellHeight = canvas.height / rows;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            ctx.fillStyle = maze[y][x] === 0 ? "black" : "white";
            ctx.fillRect(x * cellWidth, y * cellHeight, cellWidth, cellHeight);
        }
    }

    drawPositionMarker(currentPosition, "green");
    if (destination) drawPositionMarker(destination, "blue");
}

function drawPositionMarker(position, color) {
    if (!ctx || !position) return;
    const cols = maze[0].length;
    const rows = maze.length;
    const cellWidth = canvas.width / cols;
    const cellHeight = canvas.height / rows;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(
        (position[0] + 0.5) * cellWidth,
        (position[1] + 0.5) * cellHeight,
        Math.max(2, Math.min(cellWidth, cellHeight) * 1.5),
        0,
        2 * Math.PI
    );
    ctx.fill();
}

function getGridCell(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
        x: Math.floor((event.clientX - bounds.left) * maze[0].length / bounds.width),
        y: Math.floor((event.clientY - bounds.top) * maze.length / bounds.height)
    };
}

function toggleObstacleMode() {
    obstacleMode = !obstacleMode;
    const button = document.getElementById("obstacleModeBtn");
    button.textContent = obstacleMode ? "Stop drawing obstacles" : "Draw obstacles";
    document.getElementById("mapHint").textContent = obstacleMode
        ? "Drag across the map to add obstacles. Release to replan."
        : "Click a free cell to set the destination. Green marks current position; blue marks destination.";
}

function paintObstacle(event) {
    const cell = getGridCell(event);
    if (cell.x < 0 || cell.y < 0 || cell.x >= maze[0].length || cell.y >= maze.length) return;
    const isCurrent = currentPosition[0] === cell.x && currentPosition[1] === cell.y;
    const isDestination = destination && destination[0] === cell.x && destination[1] === cell.y;
    if (isCurrent || isDestination || maze[cell.y][cell.x] === 0) return;

    maze[cell.y][cell.x] = 0;
    const cellWidth = canvas.width / maze[0].length;
    const cellHeight = canvas.height / maze.length;
    ctx.fillStyle = "black";
    ctx.fillRect(cell.x * cellWidth, cell.y * cellHeight, cellWidth, cellHeight);
    return true;
}

canvas.addEventListener("pointerdown", function(event) {
    if (!maze.length) return;
    event.preventDefault();
    if (obstacleMode) {
        isPaintingObstacles = true;
        routeGeneration++;
        canvas.setPointerCapture(event.pointerId);
        paintObstacle(event);
    } else {
        const cell = getGridCell(event);
        if (maze[cell.y] && maze[cell.y][cell.x] === 1) {
            destination = [cell.x, cell.y];
            path.push(destination.slice());
            drawMaze(maze);
            findShortestPath(maze, currentPosition, destination);
        }
    }
});

canvas.addEventListener("pointermove", function(event) {
    if (isPaintingObstacles) paintObstacle(event);
});

canvas.addEventListener("pointerup", function() {
    if (!isPaintingObstacles) return;
    isPaintingObstacles = false;
    drawMaze(maze);
    if (destination) findShortestPath(maze, currentPosition, destination);
});

canvas.addEventListener("pointercancel", function() {
    if (!isPaintingObstacles) return;
    isPaintingObstacles = false;
    drawMaze(maze);
    if (destination) findShortestPath(maze, currentPosition, destination);
});

function clearObstacles() {
    if (!baseMaze.length) return;
    routeGeneration++;
    maze = baseMaze.map(row => row.slice());
    drawMaze(maze);
    if (destination) findShortestPath(maze, currentPosition, destination);
}

    async function sendMessage(event) {
        if (event) event.preventDefault(); // Prevents page refresh if inside a form
    
        const inputField = document.getElementById("user-input");
        const message = inputField.value.trim();
        if (!message) return;
        console.log("Sending message:", message);
        updateText(message);
        inputField.value = "";
        await post_to_api(message);
    }

    function startVoiceInput() {
        const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.lang = 'en-US';
        recognition.interimResults = false; // Only capture final results
        recognition.continuous = false; // Stop after speech ends
        recognition.maxAlternatives = 1; 
    
        let timeout; // Timeout for detecting pause
    
        recognition.onstart = function () {
            document.getElementById("mic-button").style.background = "#2ecc71"; // Indicate listening
            clearTimeout(timeout); // Reset timeout
        };
    
        recognition.onresult = function (event) {
            const transcript = event.results[0][0].transcript;
            document.getElementById("user-input").value = transcript;
            // Set timeout to stop recognition if user pauses for 2 seconds
            timeout = setTimeout(() => {
                recognition.stop();
            }, 5000);
            updateText(transcript);
            post_to_api(transcript);
            
        };
    
        recognition.onend = function () {
            document.getElementById("mic-button").style.background = "#e74c3c"; // Reset color
        };
    
        recognition.start();
    }

    async function post_to_api(message) {

        try {
            const response = await fetch(API + "chatInput", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ text: message, name: "User", id: Thread_id })
            });
    
            const responseData = await response.json();
            let data = responseData.response;
            await send_path(data);
            delay(5000);
            await turn_on_status();
        }
        catch (error) {
            console.error("Error finding path:", error);
        }
    }

    async function turn_on_status() {
        try {
            const response = await fetch(API + "status_on", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ thread_id: Thread_id, name: "User" })
            });
    
            const responseData = await response.json();
            let data = responseData.response;
            await send_path(data);
        }
        catch (error) {
            console.error("Error finding path:", error);
        }
    }

    async function send_path(data) {
        console.log(data);
        if (typeof data === "string") { 
            updateText(data);
            speak(data);
        } else {
            for (let i = 0; i < data.length; i++) {
                console.log(typeof data[i]);
                if (typeof data[i] === "string") {
                    console.log("Processing message:", data[i]);
                    await mid_text(data[i]);  // Ensure mid_text completes before moving forward
                } else {  
                    console.log("Processing route:", data[i]);
                    const end = data[i].B.split(" ").map(Number);
                    destination = end;
                    path.push(end);
                    drawMaze(maze);
                    await findShortestPath(maze, currentPosition, destination);
                }
            }
            console.log("All routes processed successfully!");
            let chatInput_2 = document.getElementById("chatInput_2");
            chatInput_2.style.display = "none";
            let chatInput_1 = document.getElementById("chatInput");
            chatInput_1.style.display = "flex";
        }
    }
    function updateText(text) {
        const outputDiv = document.getElementById("out-put-test");
        if (outputDiv) outputDiv.textContent = text;
    }
    async function mid_text(text) {
        speak(text);
        updateText(text);
        let chatInput = document.getElementById("chatInput");
        chatInput.style.display = "none";
        let chatInput_2 = document.getElementById("chatInput_2");
        chatInput_2.style.display = "flex";
        const response1 = await fetch(API + "question_for_user", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text, user_response: "", thread_id: Thread_id, name: "User" })
        });
    
        const data = await response1.json(); // Extract response text
        console.log("Response from API:", data.response[0]);
    
        let result1 = data.response[0];
    
        if (result1 === "wait") {
            console.log("Waiting for user input...");
            let result2 = await wait_until_fun(text);
            while (result2 === "wait") {
                result2 = await wait_until_fun(text);
            }
            document.getElementById("user-input").value = "";  // Clear input field after use
        } else if (result1 === "move") {
            updateText(result1);
        }else{
            updateText(result1);
        }
    }
    
    function waitForUserInput() {
        return new Promise(resolve => {
            let inputField = document.getElementById("userInput");
            let micButton = document.getElementById("micButton");

            inputField.classList.add("waiting");
            inputField.focus();
            window.resolveInput = function() {
                let value = inputField.value.trim();
                if (value) {
                    inputField.classList.remove("waiting");
                    inputField.value = ""; // Clear input
                    resolve(value);
                } else {
                    alert("Please enter a message before submitting.");
                }
            };
            micButton.onclick = function() {
                startVoiceInput_wait(resolve);
            };
        });
    }

    function startVoiceInput_wait(resolve) {
        const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.continuous = false;
    
        let timeout; // Detect speech pause
    
        recognition.onstart = function () {
            document.getElementById("micButton").style.background = "#2ecc71"; // Change color
        };
    
        recognition.onresult = function (event) {
            const transcript = event.results[0][0].transcript;
            document.getElementById("userInput").value = transcript; // Fill input with speech text
    
            // Stop recognition if the user pauses for 2 seconds
            timeout = setTimeout(() => {
                recognition.stop();
                resolve(transcript); // Resolve the Promise with speech input
            }, 5000);
        };
    
        recognition.onend = function () {
            document.getElementById("micButton").style.background = "#e74c3c"; // Reset color
        };
    
        recognition.start();
    }
    
    
    async function wait_until_fun(text) {

        const message = await waitForUserInput();
    
        console.log("Sending message:", message);
        updateText(message);
    
        const response2 = await fetch(API + "user_response", {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: text, user_response: message, thread_id: Thread_id, name: "User" })
        });
    
        const data = await response2.json();
        console.log("User response result:", data.response);
        if( data.response[0][0] === "location" ){
            await send_path(data.response[1]);
        }
        let chatInput_2 = document.getElementById("chatInput_2");
        chatInput_2.style.display = "none";
        let chatInput_1 = document.getElementById("chatInput");
        chatInput_1.style.display = "flex";
        return data.response[0];  // Extract response text
    }
    
    
    async function findShortestPath(maze, start, end) {
        const requestId = ++routeGeneration;
        try {
            await vehicleMovement;
            if (requestId !== routeGeneration) return;
            const response = await fetch(API + "a_star_algo", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    maze: maze,
                    start: { x: start[1], y: start[0] },
                    end: { x: end[1], y: end[0] }
                })
            });
    
            if (!response.ok) throw new Error(`Route request failed: ${response.status}`);
            const data = await response.json();
            if (requestId !== routeGeneration) return;
            if (!Array.isArray(data.path) || data.path.length === 0) {
                updateText("No route found. Adjust the obstacles or destination.");
                return;
            }
            await plotPath(data, requestId);
        } catch (error) {
            console.error("Error finding path:", error);
        }
    }
    function drawArrow(ctx, fromX, fromY, toX, toY) {
        const headLength = 4; // Arrowhead size
        const angle = Math.atan2(toY - fromY, toX - fromX); // Angle of direction
    
        ctx.strokeStyle = "blue";
        ctx.lineWidth = 4;
    
        // Draw route segment
        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(toX, toY);
        ctx.stroke();
    
        // Draw arrowhead
        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - headLength * Math.cos(angle - Math.PI / 6), toY - headLength * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(toX - headLength * Math.cos(angle + Math.PI / 6), toY - headLength * Math.sin(angle + Math.PI / 6));
        ctx.lineTo(toX, toY);
        ctx.fillStyle = "blue";
        ctx.fill();
    }
    
    
    async function plotPath(route, requestId) {
        const directions = route.directions;
        const routePath = route.path;
        for (let i = 1; i < routePath.length; i++) {
            if (requestId !== routeGeneration) return;
            await delay(100); // Wait for 100ms before drawing the next line
            if (requestId !== routeGeneration) return;
            const direction = directions[i - 1];
            if (typeof direction !== "string") {
                throw new Error("Route response is missing a movement direction.");
            }
            drawArrow(ctx, routePath[i - 1][1], routePath[i - 1][0], routePath[i][1], routePath[i][0]);
            vehicleMovement = moveVehicle(direction);
            await vehicleMovement;
            currentPosition = [routePath[i][1], routePath[i][0]];
            drawPositionMarker(currentPosition, "green");
            await save_last_path();
        }
    }

    async function moveVehicle(direction){
        const response = await fetch(API + "moveVehicle", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({direction:direction})
        });

        if (!response.ok) throw new Error(`Vehicle command failed: ${response.status}`);
        const data = await response.json();
        console.log(data.message)
        if (data.message !== "moving") throw new Error(data.message);
    }
    
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    
    async function save_last_path() {
        const response = await fetch(API + "saveLastPath", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ end: `${currentPosition[0]} ${currentPosition[1]}` })
        });
        if (!response.ok) throw new Error(`Position update failed: ${response.status}`);
    }
window.addEventListener("beforeunload", function(event) {
    save_last_path();

    // Optional: Display a warning before closing (not always reliable in modern browsers)
    event.preventDefault();
    event.returnValue = ''; // Some browsers require this for a confirmation dialog
});

function resetMaze() {
    path = [];
    destination = null;
    localStorage.removeItem("lastPosition");
    if (maze.length) drawMaze(maze); // Ensure maze is available
}

// Draw initial maze
canvas.style.display = "none";
