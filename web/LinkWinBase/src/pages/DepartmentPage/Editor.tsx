import { useRef, useState } from 'react'
import {
  Button,
  Checkbox,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Switch,
  message
} from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import ContinueAdding from '@shared/components/ContinueAdding'
import MultiLangInput from '@shared/components/MultiLangInput'
import FormSection from '@shared/components/FormSection'
import { saveRecord } from '@/api/organization'
import type {
  Directory,
  Department,
  DepartmentInput,
  EmployeeInput,
  Employee
} from '@/types/organization'
import {
  assignment,
  employeeForm,
  employeePayload,
  departmentPayload,
  descendants,
  levels,
  options,
  statuses,
  empTypes,
  type Target
} from './model'
import styles from './index.module.css'

const required = [{ required: true }]
const search = { optionFilterProp: 'label' }
function DepartmentFields({ data, row }: { data: Directory; row: Department | undefined }) {
  const excluded = descendants(data.departments, row?.id ?? -1)
  const parents = data.departments
    .filter((d) => !excluded.has(d.id))
    .map((d) => ({ value: d.id, label: d.displayName + ' · ' + d.deptCode }))
  const directors = data.employees.filter((e) =>
    e.assignments.some((a) => a.deptId === row?.id && a.effective)
  )
  return (
    <>
      <Form.Item name="parentId" label="上级部门">
        <Select showSearch={search} options={[{ value: 0, label: '顶级节点' }, ...parents]} />
      </Form.Item>
      <div className={styles.grid}>
        <Form.Item name="deptCode" label="部门编码" rules={required}>
          <Input maxLength={50} />
        </Form.Item>
        <Form.Item name="deptType" label="部门类型" rules={required}>
          <Select options={options(levels)} />
        </Form.Item>
      </div>
      <MultiLangInput name="names" label="部门名称" maxLength={200} />
      <Form.Item name="companyId" label="法人公司">
        <Select
          showSearch={search}
          allowClear
          placeholder="沿用上级法人公司"
          options={data.companies}
        />
      </Form.Item>
      <Form.Item name="directorId" label="部门负责人">
        <Select
          showSearch={search}
          options={[
            { value: 0, label: '暂未指定' },
            ...directors.map((e) => ({ value: e.id, label: e.empName + ' · ' + e.empCode }))
          ]}
        />
      </Form.Item>
      <div className={styles.grid}>
        <Form.Item name="sortIndex" label="排序">
          <InputNumber precision={0} />
        </Form.Item>
        <Form.Item name="isActived" label="启用" valuePropName="checked">
          <Switch />
        </Form.Item>
      </div>
    </>
  )
}

function EmployeeFields({ data, row }: { data: Directory; row: Employee | undefined }) {
  const bound = new Set(data.employees.filter((e) => e.id !== row?.id).map((e) => e.authUserId))
  const depts = data.departments.map((d) => ({
    value: d.id,
    label: d.displayName + ' · ' + d.deptCode,
    disabled: !d.isActived
  }))
  return (
    <>
      <FormSection title="基本信息" defaultOpen>
        <div className={styles.grid}>
          <Form.Item name="empCode" label="员工编号" rules={required}>
            <Input maxLength={50} />
          </Form.Item>
          <Form.Item name="empName" label="员工姓名" rules={required}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="nameEn" label="英文姓名">
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="empStatus" label="员工状态" rules={required}>
            <Select options={options(statuses)} />
          </Form.Item>
          <Form.Item name="phone" label="联系电话">
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="email" label="电子邮箱" rules={[{ type: 'email' }]}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="entryDate" label="入职日期">
            <Input type="date" />
          </Form.Item>
          <Form.Item name="leaveDate" label="离职日期">
            <Input type="date" />
          </Form.Item>
        </div>
      </FormSection>
      <FormSection title="系统账号" defaultOpen>
        <Form.Item name="authUserId" label="关联用户">
          <Select
            showSearch={search}
            options={[
              { value: 0, label: '未关联' },
              ...data.users.filter((u) => !bound.has(u.value))
            ]}
          />
        </Form.Item>
      </FormSection>
      <FormSection title="任职信息" defaultOpen>
        <Form.List name="assignments">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name }) => (
                <section className={styles.link} key={key}>
                  <div className={styles.heading}>
                    任职 {name + 1}
                    <Popconfirm
                      title="移除此任职？调岗时建议保留原记录并填写结束日期。"
                      onConfirm={() => remove(name)}
                    >
                      <Button size="small" danger type="text">
                        移出
                      </Button>
                    </Popconfirm>
                  </div>
                  <Form.Item hidden name={[name, 'id']}>
                    <InputNumber />
                  </Form.Item>
                  <Form.Item name={[name, 'deptId']} label="所属部门" rules={required}>
                    <Select
                      showSearch={search}
                      disabled={!!row?.assignments[key]?.id}
                      options={depts}
                    />
                  </Form.Item>
                  <div className={styles.grid}>
                    <Form.Item name={[name, 'empType']} label="任职类型" rules={required}>
                      <Select options={options(empTypes)} />
                    </Form.Item>
                    <Form.Item name={[name, 'sortIndex']} label="排序">
                      <InputNumber precision={0} />
                    </Form.Item>
                    <Form.Item name={[name, 'begDate']} label="开始日期">
                      <Input type="date" />
                    </Form.Item>
                    <Form.Item name={[name, 'endDate']} label="结束日期">
                      <Input type="date" />
                    </Form.Item>
                    <Form.Item name={[name, 'isPrimary']} valuePropName="checked">
                      <Checkbox>主部门</Checkbox>
                    </Form.Item>
                    <Form.Item name={[name, 'isActived']} valuePropName="checked">
                      <Checkbox>启用任职</Checkbox>
                    </Form.Item>
                  </div>
                  <Form.Item name={[name, 'remark']} label="任职备注">
                    <Input maxLength={255} />
                  </Form.Item>
                </section>
              ))}
              <Button
                type="dashed"
                block
                onClick={() => add({ ...assignment(0, fields.length === 0), deptId: undefined })}
              >
                ＋ 添加任职
              </Button>
            </>
          )}
        </Form.List>
      </FormSection>
    </>
  )
}

type Props = {
  target: Target
  data: Directory
  onClose: () => void
  onSaved: (id: number, keep: boolean) => void
}
export default function Editor({ target, data, onClose, onSaved }: Props) {
  const [saving, setSaving] = useState(false)
  const [keep, setKeep] = useState(false)
  const [form] = Form.useForm<DepartmentInput | EmployeeInput>()
  const lock = useRef(false)
  const dept = target.kind === 'department'
  const initial = dept
    ? (target.row ?? {
        parentId: target.parent,
        deptType: 7,
        sortIndex: 0,
        isActived: true,
        directorId: 0
      })
    : employeeForm(target.row, target.addTo)
  const title = (target.row ? '编辑' : '新增') + (dept ? '部门' : '员工')
  const cancel = () => {
    if (lock.current) return
    if (!form.isFieldsTouched()) return onClose()
    Modal.confirm({ centered: true, title: '放弃未保存的修改？', onOk: onClose })
  }
  async function save(values: DepartmentInput | EmployeeInput) {
    if (lock.current) return
    lock.current = true
    setSaving(true)
    try {
      const payload =
        'deptCode' in values
          ? departmentPayload(values, dept ? target.row : undefined)
          : employeePayload(values, dept ? undefined : target.row)
      const id = await saveRecord(target.row?.id ?? 0, payload)
      message.success('已保存')
      if (keep) form.resetFields()
      onSaved(id, keep)
    } catch {
      // 请求层提示错误，保留当前输入。
    } finally {
      lock.current = false
      setSaving(false)
    }
  }
  return (
    <EditorDrawer
      mobileDrawer
      title={title}
      width={dept ? 540 : 700}
      formId="org-editor"
      saving={saving}
      onCancel={cancel}
      footerStart={
        !target.row && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
      }
    >
      <Form
        form={form}
        layout="vertical"
        id="org-editor"
        initialValues={initial}
        onFinish={(values) => void save(values)}
        disabled={saving}
        scrollToFirstError={{ focus: true }}
      >
        {dept ? (
          <DepartmentFields data={data} row={target.row} />
        ) : (
          <EmployeeFields data={data} row={target.row} />
        )}
        <Form.Item name="remark" label="备注">
          <Input.TextArea maxLength={255} rows={2} />
        </Form.Item>
      </Form>
    </EditorDrawer>
  )
}
