const STORAGE_KEY = 'suggestions';
const UPVOTES_KEY = 'user_upvotes';
const COMMENTS_KEY = 'user_comments';

const elements = {
    form: document.getElementById('suggestion-form'),
    titleInput: document.getElementById('title'),
    descriptionInput: document.getElementById('description'),
    titleCount: document.getElementById('title-count'),
    descriptionCount: document.getElementById('description-count'),
    suggestionsContainer: document.getElementById('suggestions-container'),
    stats: document.getElementById('stats')
};

function initializeApp() {
    setCurrentDate();
    loadSuggestions();
    setupEventListeners();
}

function setCurrentDate() {
    const dateElement = document.getElementById('current-date');
    if (dateElement) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const today = new Date().toLocaleDateString('en-US', options);
        dateElement.textContent = today;
    }
}

function setupEventListeners() {
    elements.form.addEventListener('submit', handleFormSubmit);
    elements.titleInput.addEventListener('input', updateCharCount);
    elements.descriptionInput.addEventListener('input', updateCharCount);
}

function updateCharCount(event) {
    const input = event.target;
    const countElement = input.id === 'title' ? elements.titleCount : elements.descriptionCount;
    const maxLength = input.maxLength;
    const currentLength = input.value.length;
    countElement.textContent = `${currentLength}/${maxLength}`;
    
    if (currentLength > maxLength * 0.9) {
        countElement.style.color = '#f5576c';
    } else {
        countElement.style.color = '#718096';
    }
}

function handleFormSubmit(event) {
    event.preventDefault();
    
    const title = elements.titleInput.value.trim();
    const description = elements.descriptionInput.value.trim();
    
    if (!title || !description) {
        alert('Please fill in both the title and description!');
        return;
    }
    
    const suggestion = {
        id: Date.now(),
        title: title,
        description: description,
        upvotes: 0,
        timestamp: new Date().toISOString(),
        comments: []
    };
    
    saveSuggestion(suggestion);
    
    elements.form.reset();
    elements.titleCount.textContent = '0/100';
    elements.descriptionCount.textContent = '0/500';
    
    showSuccessAnimation();
}

function showSuccessAnimation() {
    const btn = elements.form.querySelector('.submit-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = 'Submitted!';
    btn.style.background = '#ffffff';
    btn.style.color = '#000000';
    
    setTimeout(() => {
        btn.innerHTML = originalText;
        btn.style.background = '';
        btn.style.color = '';
    }, 2000);
}

function saveSuggestion(suggestion) {
    const suggestions = getSuggestions();
    suggestions.push(suggestion);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(suggestions));
    loadSuggestions();
}

function getSuggestions() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function loadSuggestions() {
    const suggestions = getSuggestions();
    const sortedSuggestions = suggestions.sort((a, b) => b.upvotes - a.upvotes);
    
    updateStats(suggestions.length);
    displaySuggestions(sortedSuggestions);
}

function updateStats(count) {
    elements.stats.innerHTML = `<span class="stat-badge">${count} Suggestion${count !== 1 ? 's' : ''}</span>`;
}

function displaySuggestions(suggestions) {
    if (suggestions.length === 0) {
        elements.suggestionsContainer.innerHTML = `
            <div class="empty-state">
                <p>No suggestions submitted yet. Share your thoughts to improve VJEC.</p>
            </div>
        `;
        return;
    }
    
    elements.suggestionsContainer.innerHTML = suggestions.map(suggestion => 
        createSuggestionCard(suggestion)
    ).join('');
    
    attachEventListeners();
}

function createSuggestionCard(suggestion) {
    const date = new Date(suggestion.timestamp);
    const formattedDate = formatDate(date);
    const commentCount = suggestion.comments ? suggestion.comments.length : 0;
    const hasUpvoted = checkIfUserUpvoted(suggestion.id);
    const hasCommented = checkIfUserCommented(suggestion.id);
    
    const commentsHTML = suggestion.comments && suggestion.comments.length > 0
        ? suggestion.comments.map(comment => `
            <div class="comment-item">
                <div class="comment-text">${escapeHtml(comment.text)}</div>
                <div class="comment-time">${formatDate(new Date(comment.timestamp))}</div>
            </div>
        `).join('')
        : '<p style="color: #718096; font-style: italic;">No comments yet. Be the first to comment!</p>';
    
    const commentFormHTML = hasCommented 
        ? '<p style="color: #718096; font-style: italic; padding: 15px; background: #f7fafc; border-radius: 8px;">You have already commented on this suggestion.</p>'
        : `
            <div class="comment-input-group">
                <input 
                    type="text" 
                    class="comment-input" 
                    placeholder="Write a comment..." 
                    data-suggestion-id="${suggestion.id}"
                >
                <button class="comment-submit-btn" data-suggestion-id="${suggestion.id}">
                    Post
                </button>
            </div>
        `;
    
    return `
        <div class="suggestion-card" data-id="${suggestion.id}">
            <div class="suggestion-header">
                <h3 class="suggestion-title">${escapeHtml(suggestion.title)}</h3>
                <button class="upvote-btn" data-id="${suggestion.id}" ${hasUpvoted ? 'disabled' : ''}>
                    <span>Upvote: ${suggestion.upvotes}</span>
                </button>
            </div>
            <p class="suggestion-description">${escapeHtml(suggestion.description)}</p>
            <div class="suggestion-footer">
                <span class="timestamp">${formattedDate}</span>
                <button class="comment-btn" data-id="${suggestion.id}">
                    Comments (${commentCount})
                </button>
            </div>
            <div class="comments-section hidden" id="comments-${suggestion.id}">
                <div class="comment-form">
                    ${commentFormHTML}
                </div>
                <div class="comments-list">
                    ${commentsHTML}
                </div>
            </div>
        </div>
    `;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(date) {
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    
    if (diffInSeconds < 60) {
        return 'Just now';
    } else if (diffInSeconds < 3600) {
        const minutes = Math.floor(diffInSeconds / 60);
        return `${minutes} minute${minutes !== 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 86400) {
        const hours = Math.floor(diffInSeconds / 3600);
        return `${hours} hour${hours !== 1 ? 's' : ''} ago`;
    } else if (diffInSeconds < 604800) {
        const days = Math.floor(diffInSeconds / 86400);
        return `${days} day${days !== 1 ? 's' : ''} ago`;
    } else {
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }
}

function attachEventListeners() {
    const upvoteButtons = document.querySelectorAll('.upvote-btn');
    upvoteButtons.forEach(btn => {
        btn.addEventListener('click', handleUpvote);
    });
    
    const commentButtons = document.querySelectorAll('.comment-btn');
    commentButtons.forEach(btn => {
        btn.addEventListener('click', toggleComments);
    });
    
    const commentSubmitButtons = document.querySelectorAll('.comment-submit-btn');
    commentSubmitButtons.forEach(btn => {
        btn.addEventListener('click', handleCommentSubmit);
    });
    
    const commentInputs = document.querySelectorAll('.comment-input');
    commentInputs.forEach(input => {
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                handleCommentSubmit(e);
            }
        });
    });
}

function getUserUpvotes() {
    const data = localStorage.getItem(UPVOTES_KEY);
    return data ? JSON.parse(data) : [];
}

function saveUserUpvote(suggestionId) {
    const upvotes = getUserUpvotes();
    if (!upvotes.includes(suggestionId)) {
        upvotes.push(suggestionId);
        localStorage.setItem(UPVOTES_KEY, JSON.stringify(upvotes));
    }
}

function checkIfUserUpvoted(suggestionId) {
    const upvotes = getUserUpvotes();
    return upvotes.includes(suggestionId);
}

function getUserComments() {
    const data = localStorage.getItem(COMMENTS_KEY);
    return data ? JSON.parse(data) : [];
}

function saveUserComment(suggestionId) {
    const comments = getUserComments();
    if (!comments.includes(suggestionId)) {
        comments.push(suggestionId);
        localStorage.setItem(COMMENTS_KEY, JSON.stringify(comments));
    }
}

function checkIfUserCommented(suggestionId) {
    const comments = getUserComments();
    return comments.includes(suggestionId);
}

function handleUpvote(event) {
    const suggestionId = parseInt(event.currentTarget.dataset.id);
    
    if (checkIfUserUpvoted(suggestionId)) {
        alert('You have already upvoted this suggestion!');
        return;
    }
    
    const suggestions = getSuggestions();
    const suggestion = suggestions.find(s => s.id === suggestionId);
    
    if (suggestion) {
        suggestion.upvotes += 1;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(suggestions));
        saveUserUpvote(suggestionId);
        loadSuggestions();
    }
}

function toggleComments(event) {
    const suggestionId = event.currentTarget.dataset.id;
    const commentsSection = document.getElementById(`comments-${suggestionId}`);
    commentsSection.classList.toggle('hidden');
    
    const btn = event.currentTarget;
    if (commentsSection.classList.contains('hidden')) {
        btn.style.background = 'rgba(102, 126, 234, 0.1)';
        btn.style.color = '#667eea';
    } else {
        btn.style.background = '#667eea';
        btn.style.color = '#ffffff';
    }
}

function handleCommentSubmit(event) {
    const suggestionId = parseInt(event.currentTarget.dataset.suggestionId);
    
    if (checkIfUserCommented(suggestionId)) {
        alert('You have already commented on this suggestion!');
        return;
    }
    
    const input = document.querySelector(`.comment-input[data-suggestion-id="${suggestionId}"]`);
    const commentText = input.value.trim();
    
    if (!commentText) {
        alert('Please enter a comment!');
        return;
    }
    
    const suggestions = getSuggestions();
    const suggestion = suggestions.find(s => s.id === suggestionId);
    
    if (suggestion) {
        if (!suggestion.comments) {
            suggestion.comments = [];
        }
        
        const comment = {
            id: Date.now(),
            text: commentText,
            timestamp: new Date().toISOString()
        };
        
        suggestion.comments.push(comment);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(suggestions));
        saveUserComment(suggestionId);
        
        input.value = '';
        
        const commentsSection = document.getElementById(`comments-${suggestionId}`);
        const wasHidden = commentsSection.classList.contains('hidden');
        
        loadSuggestions();
        
        if (!wasHidden) {
            const newCommentsSection = document.getElementById(`comments-${suggestionId}`);
            newCommentsSection.classList.remove('hidden');
            
            const btn = document.querySelector(`.comment-btn[data-id="${suggestionId}"]`);
            btn.style.background = '#667eea';
            btn.style.color = '#ffffff';
        }
    }
}

document.addEventListener('DOMContentLoaded', initializeApp);
