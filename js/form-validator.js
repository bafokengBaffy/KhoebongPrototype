// ===== FORM VALIDATION =====
class FormValidator {
    constructor(formId, config = {}) {
        this.form = document.getElementById(formId);
        if (!this.form) return;
        
        this.config = {
            showErrors: true,
            realtimeValidation: true,
            scrollToError: true,
            errorClass: 'is-invalid',
            validClass: 'is-valid',
            ...config
        };
        
        this.init();
    }
    
    init() {
        this.form.setAttribute('novalidate', true);
        
        if (this.config.realtimeValidation) {
            this.setupRealtimeValidation();
        }
        
        this.form.addEventListener('submit', (e) => this.handleSubmit(e));
    }
    
    setupRealtimeValidation() {
        const inputs = this.form.querySelectorAll('input, textarea, select');
        
        inputs.forEach(input => {
            input.addEventListener('blur', () => this.validateField(input));
            input.addEventListener('input', () => this.clearFieldError(input));
        });
    }
    
    handleSubmit(e) {
        e.preventDefault();
        
        if (this.validateAll()) {
            this.submitForm();
        } else {
            if (this.config.scrollToError) {
                this.scrollToFirstError();
            }
            
            if (this.config.showErrors) {
                this.showFormErrors();
            }
        }
    }
    
    validateAll() {
        let isValid = true;
        const fields = this.form.querySelectorAll('input, textarea, select');
        
        fields.forEach(field => {
            if (!this.validateField(field)) {
                isValid = false;
            }
        });
        
        return isValid;
    }
    
    validateField(field) {
        const value = field.value.trim();
        const type = field.type;
        const name = field.name || field.id;
        
        // Clear previous error
        this.clearFieldError(field);
        
        // Skip validation for hidden fields
        if (field.type === 'hidden') return true;
        
        // Required validation
        if (field.hasAttribute('required') && !value) {
            this.setFieldError(field, 'This field is required');
            return false;
        }
        
        // Email validation
        if ((type === 'email' || name.includes('email')) && value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                this.setFieldError(field, 'Please enter a valid email address');
                return false;
            }
        }
        
        // Phone validation
        if ((name.includes('phone') || name.includes('tel')) && value) {
            const phoneRegex = /^[\d\s\-\+\(\)]{10,}$/;
            if (!phoneRegex.test(value.replace(/\s/g, ''))) {
                this.setFieldError(field, 'Please enter a valid phone number (e.g., +266 1234 5678)');
                return false;
            }
        }
        
        // URL validation
        if ((type === 'url' || name.includes('url')) && value) {
            try {
                new URL(value);
            } catch (_) {
                this.setFieldError(field, 'Please enter a valid URL');
                return false;
            }
        }
        
        // Password validation
        if (type === 'password' && value) {
            if (value.length < 6) {
                this.setFieldError(field, 'Password must be at least 6 characters');
                return false;
            }
        }
        
        // File validation
        if (type === 'file') {
            const maxSize = field.getAttribute('data-max-size');
            if (maxSize && field.files.length > 0) {
                const fileSize = field.files[0].size;
                const maxSizeBytes = this.parseFileSize(maxSize);
                
                if (fileSize > maxSizeBytes) {
                    this.setFieldError(field, `File size must be less than ${maxSize}`);
                    return false;
                }
            }
        }
        
        // Custom validation rules
        const validationRules = field.getAttribute('data-validate');
        if (validationRules) {
            const rules = validationRules.split('|');
            for (const rule of rules) {
                if (rule.startsWith('min:') && value.length < parseInt(rule.split(':')[1])) {
                    const min = rule.split(':')[1];
                    this.setFieldError(field, `Must be at least ${min} characters`);
                    return false;
                }
                
                if (rule.startsWith('max:') && value.length > parseInt(rule.split(':')[1])) {
                    const max = rule.split(':')[1];
                    this.setFieldError(field, `Must be less than ${max} characters`);
                    return false;
                }
                
                if (rule === 'numeric' && value && !/^\d+$/.test(value)) {
                    this.setFieldError(field, 'Must be a number');
                    return false;
                }
                
                if (rule.startsWith('regex:')) {
                    const regexPattern = rule.replace('regex:', '');
                    const regex = new RegExp(regexPattern);
                    if (!regex.test(value)) {
                        this.setFieldError(field, 'Invalid format');
                        return false;
                    }
                }
            }
        }
        
        // Mark as valid
        field.classList.remove(this.config.errorClass);
        field.classList.add(this.config.validClass);
        
        return true;
    }
    
    setFieldError(field, message) {
        field.classList.remove(this.config.validClass);
        field.classList.add(this.config.errorClass);
        
        // Create or update error message element
        let errorElement = field.parentElement.querySelector('.invalid-feedback');
        
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.className = 'invalid-feedback';
            field.parentElement.appendChild(errorElement);
        }
        
        errorElement.textContent = message;
        errorElement.style.display = 'block';
    }
    
    clearFieldError(field) {
        field.classList.remove(this.config.errorClass);
        
        const errorElement = field.parentElement.querySelector('.invalid-feedback');
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }
    
    showFormErrors() {
        const errors = this.form.querySelectorAll('.' + this.config.errorClass);
        
        if (errors.length > 0) {
            const errorMessages = Array.from(errors)
                .map(field => {
                    const errorElement = field.parentElement.querySelector('.invalid-feedback');
                    return errorElement ? errorElement.textContent : 'Invalid field';
                })
                .filter(msg => msg)
                .join(', ');
            
            // Show toast notification
            if (typeof showToast === 'function') {
                showToast(`Please fix the following errors: ${errorMessages}`, 'error');
            }
        }
    }
    
    scrollToFirstError() {
        const firstError = this.form.querySelector('.' + this.config.errorClass);
        if (firstError) {
            firstError.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
            
            // Focus on the field
            setTimeout(() => firstError.focus(), 300);
        }
    }
    
    parseFileSize(sizeString) {
        const units = {
            'B': 1,
            'KB': 1024,
            'MB': 1024 * 1024,
            'GB': 1024 * 1024 * 1024
        };
        
        const match = sizeString.match(/^(\d+(?:\.\d+)?)\s*(B|KB|MB|GB)$/i);
        if (!match) return 0;
        
        const value = parseFloat(match[1]);
        const unit = match[2].toUpperCase();
        
        return value * (units[unit] || 1);
    }
    
    submitForm() {
        // Show loading state
        const submitBtn = this.form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
        submitBtn.disabled = true;
        
        // Collect form data
        const formData = new FormData(this.form);
        const data = {};
        
        formData.forEach((value, key) => {
            if (!data[key]) {
                data[key] = value;
            } else if (Array.isArray(data[key])) {
                data[key].push(value);
            } else {
                data[key] = [data[key], value];
            }
        });
        
        // Simulate API call
        setTimeout(() => {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            
            // Show success message
            if (typeof showToast === 'function') {
                showToast('Form submitted successfully!', 'success');
            }
            
            // Reset form
            this.form.reset();
            
            // Remove validation classes
            this.form.querySelectorAll('.' + this.config.validClass + ', .' + this.config.errorClass).forEach(el => {
                el.classList.remove(this.config.validClass, this.config.errorClass);
            });
            
            console.log('Form data submitted:', data);
            
            // In a real application, submit to backend
            // this.sendToBackend(data);
            
        }, 2000);
    }
    
    sendToBackend(data) {
        // This is where you would make the actual API call
        /*
        fetch('/api/submit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        })
        .then(response => response.json())
        .then(result => {
            console.log('Success:', result);
            showToast('Form submitted successfully!', 'success');
        })
        .catch(error => {
            console.error('Error:', error);
            showToast('Error submitting form. Please try again.', 'error');
        });
        */
    }
    
    // Static method for quick validation
    static validate(formId) {
        const validator = new FormValidator(formId);
        return validator.validateAll();
    }
}

// Initialize form validators when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Auto-initialize forms with data-validate attribute
    const forms = document.querySelectorAll('form[data-validate]');
    forms.forEach(form => {
        if (form.id) {
            new FormValidator(form.id);
        }
    });
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FormValidator;
}
