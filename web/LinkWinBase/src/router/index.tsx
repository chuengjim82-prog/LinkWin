import { lazy } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'

const BasicLayout = lazy(() => import('@/layouts/BasicLayout'))
const Login = lazy(() => import('@/pages/Login'))
const Home = lazy(() => import('@/pages/Home'))
const CrudPage = lazy(() => import('@/pages/Crud'))
const FileBucketsPage = lazy(() => import('@/pages/File/BucketsPage'))
const FileAreasPage = lazy(() => import('@/pages/File/AreasPage'))
const FileFilesPage = lazy(() => import('@/pages/File/FilesPage'))

export const routes: RouteObject[] = [
  { path: '/login', element: <Login /> },
  {
    path: '/',
    element: <BasicLayout />,
    children: [
      { index: true, element: <Navigate to="/home" replace /> },
      { path: 'home', element: <Home /> },
      { path: 'file/buckets', element: <FileBucketsPage /> },
      { path: 'file/areas', element: <FileAreasPage /> },
      { path: 'file/files', element: <FileFilesPage /> },
      { path: '*', element: <CrudPage /> }
    ]
  }
]
