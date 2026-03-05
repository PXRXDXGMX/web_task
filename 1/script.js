const buttons = document.querySelectorAll('.accordion-button');

buttons.forEach(button => {
  button.addEventListener('click', () => {
    const content = button.nextElementSibling;

    // Переключаем класс 'open' для отображения контента
    content.classList.toggle('open');
    
    // Переключаем класс 'active' для кнопки (чтобы она стала черной и знак изменился)
    button.classList.toggle('active');
  });
});