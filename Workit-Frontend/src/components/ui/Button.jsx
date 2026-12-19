const Button = ({ as: Component = 'button', variant = 'primary', size, className = '', ...props }) => (
  <Component
    {...(Component === 'button' && { type: 'button' })}
    className={`btn btn-${variant} ${size ? 'btn-' + size : ''} ${className}`}
    {...props}
  />
);

export default Button;
