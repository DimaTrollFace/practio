const update_ = () =>
  document.documentElement.style.setProperty(
    '--vh',
    `${window.innerHeight * 0.01}px`,
  );
const resize_ = () => setTimeout(update_, 1000);
window.addEventListener('orientationchange', resize_);
window.addEventListener('resize', resize_);
update_();
