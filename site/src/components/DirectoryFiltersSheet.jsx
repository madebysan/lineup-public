import { useRef } from 'react'
import { Check, ChevronDown, X } from 'lucide-react'
import { useModalFocus } from '../hooks/useModalFocus'
import { CATEGORY_FILTERS } from './CategoryBadge'
import { TAG_PRESETS } from './TagDropdown'
import { TasteSlider } from './TasteFilterModal'
import { TASTE_AXES, isDefaultTasteTarget } from '../data/tasteFilters'
import { DIRECTORY_RECIPES } from '../data/directoryRecipes'

function Group({ title, value, children }) {
  return (
    <details className="lu-group" name="refine">
      <summary>
        <span>{title}</span><span className="lu-choice">{value}</span>
        <ChevronDown size={17} aria-hidden />
      </summary>
      <div className="lu-options">{children}</div>
    </details>
  )
}

function Choices({ title, values, value, onChange, empty = '' }) {
  const items = values.map(item => typeof item === 'string' ? { value: item, label: item } : item)
  return (
    <Group title={title} value={items.find(item => item.value === value)?.label || 'Any'}>
      {items.map(item => (
        <button type="button" key={item.value} aria-pressed={value === item.value}
          onClick={() => onChange(value === item.value ? empty : item.value)}>
          {item.label}{value === item.value && <Check size={15} aria-hidden />}
        </button>
      ))}
    </Group>
  )
}

export default function DirectoryFiltersSheet({
  open, onClose, resultCount, categoryValue, onCategoryChange, styleValue, onStyleChange,
  moodValue, onMoodChange, tasteTarget, onTasteChange, sortValue, sortOptions,
  onSortChange, onApplyRecipe, onResetAll,
}) {
  const dialogRef = useRef(null)
  useModalFocus(open, dialogRef, onClose)
  if (!open) return null
  return (
    <div className="lu-shade" onMouseDown={onClose}>
      <section className="lu-filters" ref={dialogRef} tabIndex={-1}
        role="dialog" aria-modal="true" aria-labelledby="filters-title"
        onMouseDown={event => event.stopPropagation()}>
        <header>
          <h2 id="filters-title">Filters</h2>
          <button className="lu-icon" aria-label="Close filters" type="button" onClick={onClose}>
            <X size={20} aria-hidden />
          </button>
        </header>
        <div className="lu-options-scroll">
          <Group title="Quick picks" value={DIRECTORY_RECIPES.length + " presets"}>
            {DIRECTORY_RECIPES.map(recipe => (
              <button type="button" key={recipe.label}
                onClick={() => { onApplyRecipe(recipe); onClose() }}>
                {recipe.label}
              </button>
            ))}
          </Group>
          <Choices title="Format" values={CATEGORY_FILTERS} value={categoryValue}
            onChange={onCategoryChange} empty="all" />
          <Choices title="Mood" values={TAG_PRESETS.mood[0].tags}
            value={moodValue} onChange={onMoodChange} />
          <Choices title="Style" values={[...new Set(TAG_PRESETS.style.flatMap(group => group.tags))]}
            value={styleValue} onChange={onStyleChange} />
          <Group title="Taste" value={isDefaultTasteTarget(tasteTarget) ? 'Any' : 'Custom'}>
            <p>Rank comedians by the traits you like.</p>
            {TASTE_AXES.map(axis =>
              <TasteSlider key={axis.key} axis={axis} value={tasteTarget[axis.key]} onChange={onTasteChange} />
            )}
          </Group>
          <Choices title="Sort by" values={sortOptions} value={sortValue}
            onChange={onSortChange} empty="featured" />
        </div>
        <footer>
          <button type="button" onClick={onResetAll}>Reset all</button>
          <button type="button" className="lu-apply" onClick={onClose}>
            {resultCount ? 'Show ' + resultCount + (resultCount === 1 ? ' comedian' : ' comedians') : 'No matches'}
          </button>
        </footer>
      </section>
    </div>
  )
}
