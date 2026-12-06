import { Button, Card, Form, Input, Typography, message } from 'antd'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { writeSession } from '../session'

type LoginResult = {
  token: string
  userName: string
  nickName: string
}

export function LoginPage() {
  const navigate = useNavigate()

  return (
    <div className="login-page">
      <Card className="login-card" title="LinkWinBzss">
        <Typography.Paragraph type="secondary">使用 LinkWinBase 的账号登录。</Typography.Paragraph>
        <Form
          layout="vertical"
          onFinish={async (values: { userName: string; password: string }) => {
            try {
              const data = await api<LoginResult>('/api/auth/login', {
                method: 'POST',
                body: JSON.stringify(values)
              })
              writeSession(data)
              navigate('/countries', { replace: true })
            } catch (error) {
              message.error(error instanceof Error ? error.message : '登录失败')
            }
          }}
        >
          <Form.Item name="userName" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input autoFocus />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password />
          </Form.Item>
          <Button type="primary" htmlType="submit" block>
            登录
          </Button>
        </Form>
      </Card>
    </div>
  )
}
