import useMediaQuery from './useMediaQuery'

export default function useEditorDrawer() {
  return useMediaQuery('(min-width: 768px)')
}
