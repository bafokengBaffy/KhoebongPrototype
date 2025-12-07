// ===== VOICE RECORDER =====
class VoiceRecorder {
    constructor(options = {}) {
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.isRecording = false;
        this.audioBlob = null;
        this.audioUrl = null;
        
        this.config = {
            audioBitsPerSecond: 128000,
            mimeType: 'audio/webm',
            maxRecordingTime: 300000, // 5 minutes
            ...options
        };
        
        this.elements = {
            recordBtn: null,
            stopBtn: null,
            playBtn: null,
            downloadBtn: null,
            timerDisplay: null,
            statusDisplay: null,
            waveform: null
        };
        
        this.recordingTime = 0;
        this.timerInterval = null;
        
        this.init();
    }
    
    init() {
        this.cacheElements();
        this.setupEventListeners();
        this.checkMicrophonePermission();
    }
    
    cacheElements() {
        this.elements.recordBtn = document.getElementById('recordBtn');
        this.elements.stopBtn = document.getElementById('stopBtn');
        this.elements.playBtn = document.getElementById('playBtn');
        this.elements.downloadBtn = document.getElementById('downloadBtn');
        this.elements.timerDisplay = document.getElementById('recordingTimer');
        this.elements.statusDisplay = document.getElementById('recordingStatus');
        this.elements.waveform = document.getElementById('waveform');
    }
    
    setupEventListeners() {
        if (this.elements.recordBtn) {
            this.elements.recordBtn.addEventListener('click', () => this.startRecording());
        }
        
        if (this.elements.stopBtn) {
            this.elements.stopBtn.addEventListener('click', () => this.stopRecording());
        }
        
        if (this.elements.playBtn) {
            this.elements.playBtn.addEventListener('click', () => this.playRecording());
        }
        
        if (this.elements.downloadBtn) {
            this.elements.downloadBtn.addEventListener('click', () => this.downloadRecording());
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
            
            this.mediaRecorder = new MediaRecorder(stream, {
                audioBitsPerSecond: this.config.audioBitsPerSecond,
                mimeType: this.config.mimeType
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
                this.startWaveform();
            });
            
            this.mediaRecorder.addEventListener('stop', () => {
                this.isRecording = false;
                this.audioBlob = new Blob(this.audioChunks, { 
                    type: this.mediaRecorder.mimeType || 'audio/webm' 
                });
                this.audioUrl = URL.createObjectURL(this.audioBlob);
                
                this.stopTimer();
                this.updateUIAfterRecording();
                this.updateStatus('Recording complete', 'success');
                this.stopWaveform();
                
                // Stop all tracks
                stream.getTracks().forEach(track => track.stop());
            });
            
            this.mediaRecorder.start();
            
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
    
    playRecording() {
        if (!this.audioUrl) {
            this.updateStatus('No recording available to play', 'error');
            return;
        }
        
        const audio = new Audio(this.audioUrl);
        
        audio.addEventListener('play', () => {
            this.elements.playBtn.innerHTML = '<i class="fas fa-pause"></i> Pause';
            this.updateStatus('Playing recording...', 'playing');
        });
        
        audio.addEventListener('pause', () => {
            this.elements.playBtn.innerHTML = '<i class="fas fa-play"></i> Play';
            this.updateStatus('Playback paused', 'info');
        });
        
        audio.addEventListener('ended', () => {
            this.elements.playBtn.innerHTML = '<i class="fas fa-play"></i> Play';
            this.updateStatus('Playback finished', 'info');
        });
        
        if (audio.paused) {
            audio.play();
        } else {
            audio.pause();
        }
    }
    
    downloadRecording() {
        if (!this.audioBlob) {
            this.updateStatus('No recording available to download', 'error');
            return;
        }
        
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `khoebong-recording-${timestamp}.mp3`;
        
        // Convert to MP3 if needed
        const url = this.audioUrl;
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        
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
            this.elements.statusDisplay.className = `recording-status status-${type}`;
        }
        
        // Also show toast notification for important messages
        if (type === 'error' || type === 'success') {
            if (typeof showToast === 'function') {
                showToast(message, type);
            }
        }
    }
    
    updateUIForRecording() {
        this.elements.recordBtn.disabled = true;
        this.elements.stopBtn.disabled = false;
        this.elements.playBtn.disabled = true;
        this.elements.downloadBtn.disabled = true;
        
        this.elements.recordBtn.classList.add('recording');
        this.elements.stopBtn.classList.remove('hidden');
    }
    
    updateUIAfterRecording() {
        this.elements.recordBtn.disabled = false;
        this.elements.stopBtn.disabled = true;
        this.elements.playBtn.disabled = false;
        this.elements.downloadBtn.disabled = false;
        
        this.elements.recordBtn.classList.remove('recording');
        this.elements.stopBtn.classList.add('hidden');
    }
    
    disableButtons() {
        this.elements.recordBtn.disabled = true;
        this.elements.stopBtn.disabled = true;
        this.elements.playBtn.disabled = true;
        this.elements.downloadBtn.disabled = true;
    }
    
    startWaveform() {
        if (!this.elements.waveform) return;
        
        // Simple waveform animation
        const bars = 20;
        this.elements.waveform.innerHTML = '';
        
        for (let i = 0; i < bars; i++) {
            const bar = document.createElement('div');
            bar.className = 'waveform-bar';
            this.elements.waveform.appendChild(bar);
        }
        
        this.waveformInterval = setInterval(() => {
            const bars = this.elements.waveform.querySelectorAll('.waveform-bar');
            bars.forEach(bar => {
                const height = Math.random() * 80 + 20;
                bar.style.height = `${height}%`;
            });
        }, 100);
    }
    
    stopWaveform() {
        if (this.waveformInterval) {
            clearInterval(this.waveformInterval);
            this.waveformInterval = null;
        }
        
        if (this.elements.waveform) {
            this.elements.waveform.innerHTML = '';
        }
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
        
        this.updateTimerDisplay();
        this.updateStatus('Ready to record', 'info');
        this.updateUIAfterRecording();
    }
}

// Initialize voice recorder when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.voiceRecorder = new VoiceRecorder();
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = VoiceRecorder;
}
