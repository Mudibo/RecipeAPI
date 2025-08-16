document.getElementById('reg_form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(event.target);
    const data = Object.fromEntries(formData.entries());

    const response = await fetch('/register', {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: JSON.stringify(data),
    });
    const result = await response.json();
    if(result.message === 'User registered successfully'){
        window.location.href='/login';
    }else{
        alert(result.error);
    }
});