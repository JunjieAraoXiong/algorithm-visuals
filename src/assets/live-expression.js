// Display substitutions supplied by the trace. No expression is executed here.
window.AlgorithmExpression = {
  render(container, steps = []) {
    container.hidden = !steps.length;
    container.replaceChildren(...steps.map((step, index) => {
      const text = document.createElement('code');
      text.textContent = (index ? ' → ' : '') + step;
      return text;
    }));
  }
};
