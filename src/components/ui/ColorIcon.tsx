/**
 * Turns a CSS variable name into a color. The editor palette variables
 * (`--text-color-*`) hold bare HSL channels (`0, 0%, 61%`), while HeroUI v3
 * theme variables (`--foreground`, `--background`) hold complete colors.
 */
const toCssColor = (variable: string | undefined, alpha: number) => {
  if (!variable) return undefined
  if (variable.startsWith('--text-color-')) return `hsla(var(${variable}), ${alpha})`
  return alpha === 1 ? `var(${variable})` : `color-mix(in oklab, var(${variable}) ${alpha * 100}%, transparent)`
}

const ColorIcon = ({
  color,
  bgColor,
  buttonType
}: {
  buttonType: string,
  color?: string,
  bgColor?: string,
}) => {
  return (
    <span
      className='tt:relative tt:w-5 tt:h-5 tt:flex tt:items-center tt:justify-center tt:border tt:rounded-full tt:transition-transform tt:duration-200 tt:ease-in-out'
      style={{
        borderColor: toCssColor(color, 1),
        backgroundColor: toCssColor(bgColor, 0.7),
      }}
    >
      {buttonType === 'text' &&
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="currentColor"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            color: toCssColor(color, 1)
          }}
        >
          <path fillRule="evenodd" clipRule="evenodd" d="M12.8944 5.55279C12.725 5.214 12.3787 5 12 5C11.6212 5 11.2749 5.214 11.1055 5.55279L5.10555 17.5528C4.85856 18.0468 5.05878 18.6474 5.55276 18.8944C6.04674 19.1414 6.64741 18.9412 6.8944 18.4472L8.64957 14.9369C8.75862 14.9777 8.87671 15 9 15H15C15.1233 15 15.2413 14.9777 15.3504 14.9369L17.1055 18.4472C17.3525 18.9412 17.9532 19.1414 18.4472 18.8944C18.9412 18.6474 19.1414 18.0468 18.8944 17.5528L12.8944 5.55279ZM14.3819 13L12 8.23607L9.61801 13H14.3819Z" fill="currentColor"></path>
        </svg>
      }
    </span>
  )
}

export default ColorIcon