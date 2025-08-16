document.querySelectorAll('.btn-deleteRecipe').forEach(button => {
    button.addEventListener('click', (event)=> {
        const recipeId = event.target.closest('.delete-form').dataset.recipeId;
        if(confirm('Are you sure you want to delete this recipe?')){
            fetch(`/recipes/delete/${recipeId}`, {
                method:'DELETE',
                headers:{
                    'Content-Type':'application/json'
                },
            })
            .then(response => {
                if(response.ok){
                    //Remove the recipe card from the DOM
                    event.target.closest('.recipe-card').remove();
                    alert('Recipe deleted successfuly');
                }else{
                    alert('Failed to delete recipe');
                }
            })
            .catch(error =>{
                console.error('Error deleting recipe', error);
                alert('Error deleting recipe');
            });
        }
    });
});