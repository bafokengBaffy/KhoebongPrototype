// ===== FORM VALIDATION =====
class FormValidator {
    constructor(formId, config = {}) {
        this.form = document.getElementById(formId);
        if (!this.form) return;
        
        this.config = {
            showErrors: true,
            realtimeValidation: true,
            scrollToError: true,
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
        const fields = this.form.querySelectorAll('[data-validate]');
        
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
        const name = field.name;
        
        // Clear previous error
        this.clearFieldError(field);
        
        // Required validation
        if (field.hasAttribute('required') && !value) {
            this.setFieldError(field, 'This field is required');
            return false;
        }
        
        // Email validation
        if (type === 'email' && value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                this.setFieldError(field, 'Please enter a valid email address');
                return false;
            }
        }
        
        // Phone validation
        if (name.includes('phone') && value) {
            const phoneRegex = /^[\d\s\-\+\(\)]{10,}$/;
            if (!phoneRegex.test(value)) {
                this.setFieldError(field, 'Please enter a valid phone number');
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
        
        // Custom validation rules
        const validationRules = field.getAttribute('data-validate');
        if (validationRules) {
            const rules = validationRules.split('|');
            for (const rule of rules) {
                if (rule === 'min:6' && value.length < 6) {
                    this.setFieldError(field, 'Must be at least 6 characters');
                    return false;
                }
                
                if (rule === 'max:255' && value.length > 255) {
                    this.setFieldError(field, 'Must be less than 255 characters');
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
        
        return true;
    }
    
    setFieldError(field, message) {
        field.classList.add('is-invalid');
        field.classList.remove('is-valid');
        
        // Create error message element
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
        field.classList.remove('is-invalid');
        field.classList.add('is-valid');
        
        const errorElement = field.parentElement.querySelector('.invalid-feedback');
        if (errorElement) {
            errorElement.style.display = 'none';
        }
    }
    
    showFormErrors() {
        const errors = this.form.querySelectorAll('.is-invalid');
        
        if (errors.length > 0) {
            const errorMessages = Array.from(errors)
                .map(field => field.nextElementSibling?.textContent)
                .filter(msg => msg)
                .join(', ');
            
            // Show toast notification
            if (typeof showToast === 'function') {
                showToast(`Please fix the following errors: ${errorMessages}`, 'error');
            }
        }
    }
    
    scrollToFirstError() {
        const firstError = this.form.querySelector('.is-invalid');
        if (firstError) {
            firstError.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
            
            // Focus on the field
            firstError.focus();
        }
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
            data[key] = value;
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
            this.form.querySelectorAll('.is-valid, .is-invalid').forEach(el => {
                el.classList.remove('is-valid', 'is-invalid');
            });
            
            console.log('Form data:', data);
            
            // In a real application, submit to backend
            // fetch('/api/submit', {
            //     method: 'POST',
            //     body: JSON.stringify(data),
            //     headers: {
            //         'Content-Type': 'application/json'
            //     }
            // });
            
        }, 2000);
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
        new FormValidator(form.id);
    });
    
    // Example usage for specific forms
    // new FormValidator('registrationForm', {
    //     showErrors: true,
    //     realtimeValidation: true,
    //     scrollToError: true
    // });
});

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FormValidator;
}
