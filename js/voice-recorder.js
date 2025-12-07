// ===== VOICE RECORDER =====
class VoiceRecorder {
    constructor(options = {}) {
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.audioBlob = null;
        this.audioUrl = null;
        this.audioElement = null;
        
        this.config = {
            audioBitsPerSecond: 128000,
            mimeType: 'audio/webm',
            maxRecordingTime: 300000, // 5 minutes
            showWaveform: true,
            ...options
        };
        
        this.elements = {
            recordBtn: null,
            stopBtn: null,
            playBtn: null,
            downloadBtn: null,
            timerDisplay: null,
            statusDisplay: null,
            waveform: null,
            audioPlayer: null
        };
        
        this.recordingTime = 0;
        this.timerInterval = null;
        this.waveformInterval = null;
        
        this.init();
    }
    
    init() {
        this.cacheElements();
        this.setupEventListeners();
        this.checkMicrophonePermission();
        this.setupAudioPlayer();
    }
    
    cacheElements() {
        this.elements.recordBtn = document.getElementById('recordBtn');
        this.elements.stopBtn = document.getElementById('stopBtn');
        this.elements.playBtn = document.getElementById('playBtn');
        this.elements.downloadBtn = document.getElementById('downloadBtn');
        this.elements.timerDisplay = document.getElementById('recordingTimer');
        this.elements.statusDisplay = document.getElementById('recordingStatus');
        this.elements.waveform = document.getElementById('waveform');
        this.elements.audioPlayer = document.getElementById('audioPlayer');
    }
    
    setupEventListeners() {
        if (this.elements.recordBtn) {
            this.elements.recordBtn.addEventListener('click', () => this.startRecording());
        }
        
        if (this.elements.stopBtn) {
            this.elements.stopBtn.addEventListener('click', () => this.stopRecording());
        }
        
        if (this.elements.playBtn) {
            this.elements.playBtn.addEventListener('click', () => this.togglePlayback());
        }
        
        if (this.elements.downloadBtn) {
            this.elements.downloadBtn.addEventListener('click', () => this.downloadRecording());
        }
    }
    
    setupAudioPlayer() {
        if (!this.elements.audioPlayer) {
            this.audioElement = new Audio();
            this.audioElement.addEventListener('ended', () => {
                if (this.elements.playBtn) {
                    this.elements.playBtn.innerHTML = '<i class="fas fa-play"></i> Play';
                }
            });
        } else {
            this.audioElement = this.elements.audioPlayer;
        }
    }
    
    async checkMicrophonePermission() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());
            this.updateStatus('Microphone access granted', 'success');
            return true;
        } catch (error) {
            this.updateStatus('Microphone access denied. Please allow microphone access to use the recorder.', 'error');
            this.disableButtons();
            return false;
        }
    }
    
    async startRecording() {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ 
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    sampleRate: 44100
                }
            });
            
            const mimeType = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' :
                            MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' :
                            '';
            
            this.mediaRecorder = new MediaRecorder(stream, {
                audioBitsPerSecond: this.config.audioBitsPerSecond,
                mimeType: mimeType || undefined
            });
            
            this.audioChunks = [];
            
            this.mediaRecorder.addEventListener('dataavailable', (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            });
            
            this.mediaRecorder.addEventListener('start', () => {
                this.isRecording = true;
                this.recordingTime = 0;
                this.updateUIForRecording();
                this.startTimer();
                this.updateStatus('Recording...', 'recording');
                if (this.config.showWaveform) {
                    this.startWaveform();
                }
            });
            
            this.mediaRecorder.addEventListener('stop', () => {
                this.isRecording = false;
                const mimeType = this.mediaRecorder.mimeType || 'audio/webm';
                this.audioBlob = new Blob(this.audioChunks, { type: mimeType });
                this.audioUrl = URL.createObjectURL(this.audioBlob);
                
                // Set audio source
                this.audioElement.src = this.audioUrl;
                
                this.stopTimer();
                this.updateUIAfterRecording();
                this.updateStatus('Recording complete', 'success');
                this.stopWaveform();
                
                // Stop all tracks
                stream.getTracks().forEach(track => track.stop());
            });
            
            this.mediaRecorder.addEventListener('error', (error) => {
                console.error('MediaRecorder error:', error);
                this.updateStatus('Recording error occurred', 'error');
                this.stopRecording();
            });
            
            this.mediaRecorder.start(100); // Collect data every 100ms
            
            // Auto-stop after max recording time
            setTimeout(() => {
                if (this.isRecording) {
                    this.stopRecording();
                    this.updateStatus('Recording stopped automatically after 5 minutes', 'warning');
                }
            }, this.config.maxRecordingTime);
            
        } catch (error) {
            console.error('Error starting recording:', error);
            this.updateStatus('Error starting recording. Please try again.', 'error');
        }
    }
    
    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
        }
    }
    
    togglePlayback() {
        if (!this.audioUrl) {
            this.updateStatus('No recording available to play', 'error');
            return;
        }
        
        if (this.audioElement.paused) {
            this.audioElement.play();
            if (this.elements.playBtn) {
                this.elements.playBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
            }
            this.updateStatus('Playing recording...', 'playing');
        } else {
            this.audioElement.pause();
            if (this.elements.playBtn) {
                this.elements.playBtn.innerHTML = '<i class="fas fa-play"></i> Play';
            }
            this.updateStatus('Playback paused', 'info');
        }
    }
    
    downloadRecording() {
        if (!this.audioBlob) {
            this.updateStatus('No recording available to download', 'error');
            return;
        }
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const extension = this.audioBlob.type.includes('mp4') ? 'm4a' : 'webm';
        const filename = `khoebong-recording-${timestamp}.${extension}`;
        
        const url = this.audioUrl;
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        
        // Cleanup
        setTimeout(() => {
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }, 100);
        
        this.updateStatus('Download started', 'success');
    }
    
    startTimer() {
        this.timerInterval = setInterval(() => {
            this.recordingTime++;
            this.updateTimerDisplay();
        }, 1000);
    }
    
    stopTimer() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
    
    updateTimerDisplay() {
        if (this.elements.timerDisplay) {
            const minutes = Math.floor(this.recordingTime / 60).toString().padStart(2, '0');
            const seconds = (this.recordingTime % 60).toString().padStart(2, '0');
            this.elements.timerDisplay.textContent = `${minutes}:${seconds}`;
        }
    }
    
    updateStatus(message, type = 'info') {
        if (this.elements.statusDisplay) {
            this.elements.statusDisplay.textContent = message;
            this.elements.statusDisplay.className = `recorder-status status-${type}`;
        }
        
        // Also show toast notification for important messages
        if (type === 'error' || type === 'success') {
            if (typeof showToast === 'function') {
                showToast(message, type);
            }
        }
    }
    
    updateUIForRecording() {
        if (this.elements.recordBtn) {
            this.elements.recordBtn.disabled = true;
            this.elements.recordBtn.classList.add('recording');
        }
        
        if (this.elements.stopBtn) {
            this.elements.stopBtn.disabled = false;
        }
        
        if (this.elements.playBtn) {
            this.elements.playBtn.disabled = true;
        }
        
        if (this.elements.downloadBtn) {
            this.elements.downloadBtn.disabled = true;
        }
    }
    
    updateUIAfterRecording() {
        if (this.elements.recordBtn) {
            this.elements.recordBtn.disabled = false;
            this.elements.recordBtn.classList.remove('recording');
        }
        
        if (this.elements.stopBtn) {
            this.elements.stopBtn.disabled = true;
        }
        
        if (this.elements.playBtn) {
            this.elements.playBtn.disabled = false;
        }
        
        if (this.elements.downloadBtn) {
            this.elements.downloadBtn.disabled = false;
        }
    }
    
    disableButtons() {
        if (this.elements.recordBtn) this.elements.recordBtn.disabled = true;
        if (this.elements.stopBtn) this.elements.stopBtn.disabled = true;
        if (this.elements.playBtn) this.elements.playBtn.disabled = true;
        if (this.elements.downloadBtn) this.elements.downloadBtn.disabled = true;
    }
    
    startWaveform() {
        if (!this.elements.waveform) return;
        
        // Clear any existing waveform
        this.elements.waveform.innerHTML = '';
        
        // Create waveform bars
        const bars = 40;
        for (let i = 0; i < bars; i++) {
            const bar = document.createElement('div');
            bar.className = 'waveform-bar';
            this.elements.waveform.appendChild(bar);
        }
        
        // Animate waveform
        this.waveformInterval = setInterval(() => {
            const bars = this.elements.waveform.querySelectorAll('.waveform-bar');
            bars.forEach(bar => {
                const height = Math.random() * 80 + 20;
                bar.style.height = `${height}%`;
                bar.style.backgroundColor = this.getRandomColor();
            });
        }, 100);
    }
    
    stopWaveform() {
        if (this.waveformInterval) {
            clearInterval(this.waveformInterval);
            this.waveformInterval = null;
        }
        
        if (this.elements.waveform) {
            // Reset waveform bars to minimum height
            const bars = this.elements.waveform.querySelectorAll('.waveform-bar');
            bars.forEach(bar => {
                bar.style.height = '20%';
                bar.style.backgroundColor = '#4361ee';
            });
        }
    }
    
    getRandomColor() {
        const colors = [
            '#4361ee', '#3a56d4', '#7209b7', '#f72585', 
            '#4cc9f0', '#4895ef', '#560bad', '#b5179e'
        ];
        return colors[Math.floor(Math.random() * colors.length)];
    }
    
    // Utility method to get recording duration
    getRecordingDuration() {
        return this.recordingTime;
    }
    
    // Utility method to get recording size
    getRecordingSize() {
        if (!this.audioBlob) return 0;
        return this.audioBlob.size;
    }
    
    // Format file size
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    
    // Clear recording
    clearRecording() {
        if (this.audioUrl) {
            URL.revokeObjectURL(this.audioUrl);
            this.audioUrl = null;
        }
        
        this.audioBlob = null;
        this.audioChunks = [];
        this.recordingTime = 0;
        this.audioElement.src = '';
        
        if (this.elements.timerDisplay) {
            this.elements.timerDisplay.textContent = '00:00';
        }
        
        this.updateStatus('Ready to record', 'info');
        this.updateUIAfterRecording();
        this.stopWaveform();
    }
    
    // Get recording info
    getRecordingInfo() {
        return {
            duration: this.getRecordingDuration(),
            size: this.getRecordingSize(),
            formattedSize: this.formatFileSize(this.getRecordingSize()),
            type: this.audioBlob ? this.audioBlob.type : null,
            url: this.audioUrl
        };
    }
}

// Initialize voice recorder when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Check if we're on the tools page
    if (document.querySelector('.voice-recorder')) {
        window.voiceRecorder = new VoiceRecorder();
        
        // Add clear button if not exists
        if (!document.getElementById('clearBtn')) {
            const clearBtn = document.createElement('button');
            clearBtn.id = 'clearBtn';
            clearBtn.className = 'recorder-btn clear';
            clearBtn.innerHTML = '<i class="fas fa-trash"></i>';
            clearBtn.title = 'Clear Recording';
            
            const controls = document.querySelector('.recorder-controls');
            if (controls) {
                controls.appendChild(clearBtn);
                
                clearBtn.addEventListener('click', () => {
                    if (window.voiceRecorder) {
                        window.voiceRecorder.clearRecording();
                        if (typeof showToast === 'function') {
                            showToast('Recording cleared', 'info');
                        }
                    }
                });
            }
        }
    }
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = VoiceRecorder;
}
