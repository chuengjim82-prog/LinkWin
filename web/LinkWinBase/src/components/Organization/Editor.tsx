import useLanguage from '@shared/i18n/useLanguage'
import { Link } from 'react-router-dom'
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
import { saveRecord } from '@/api/Auth/Organization'
import type {
  Directory,
  Department,
  DepartmentInput,
  EmployeeInput,
  Employee
} from '@/types/Auth/Organization'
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
  const {
    reference: { text }
  } = useLanguage()
  const excluded = descendants(data.departments, row?.id ?? -1)
  const parents = data.departments
    .filter((d) => !excluded.has(d.id))
    .map((d) => ({ value: d.id, label: d.displayName + ' · ' + d.deptCode }))
  const directors = data.employees.filter((e) =>
    e.assignments.some((a) => a.deptId === row?.id && a.effective)
  )
  return (
    <>
      <Form.Item name="parentId" label={text('Department.Parent')}>
        <Select
          showSearch={search}
          options={[{ value: 0, label: text('Department.Root') }, ...parents]}
        />
      </Form.Item>
      <div className={styles.grid}>
        <Form.Item name="deptCode" label={text('Department.Code')} rules={required}>
          <Input maxLength={50} />
        </Form.Item>
        <Form.Item name="deptType" label={text('Department.Type')} rules={required}>
          <Select options={options(levels(text))} />
        </Form.Item>
      </div>
      <MultiLangInput name="names" label={text('Department.Name')} maxLength={200} />
      <Form.Item name="directorId" label={text('Department.Director')}>
        <Select
          showSearch={search}
          options={[
            { value: 0, label: text('Department.NoDirector') },
            ...directors.map((e) => ({ value: e.id, label: e.empName + ' · ' + e.empCode }))
          ]}
        />
      </Form.Item>
      <div className={styles.grid}>
        <Form.Item name="sortIndex" label={text('Department.Sort')}>
          <InputNumber precision={0} />
        </Form.Item>
        <Form.Item name="isActived" label={text('Department.Enabled')} valuePropName="checked">
          <Switch />
        </Form.Item>
      </div>
    </>
  )
}

function EmployeeFields({ data, row }: { data: Directory; row: Employee | undefined }) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const status = Form.useWatch<number>('empStatus')
  const account = Form.useWatch<number>('authUserId')
  const bound = new Set(data.employees.filter((e) => e.id !== row?.id).map((e) => e.authUserId))
  const depts = data.departments.map((d) => ({
    value: d.id,
    label: d.displayName + ' · ' + d.deptCode,
    disabled: !d.isActived
  }))
  return (
    <>
      <FormSection title={text('Employee.Basic')} defaultOpen>
        <Form.Item name="companyId" label={text('Employee.Company')}>
          <Select
            showSearch={search}
            options={[{ value: 0, label: text('Employee.NoCompany') }, ...data.companies]}
          />
        </Form.Item>
        <div className={styles.grid}>
          <Form.Item name="empCode" label={text('Employee.Code')} rules={required}>
            <Input maxLength={50} />
          </Form.Item>
          <Form.Item name="empName" label={text('Employee.Name')} rules={required}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="nameEn" label={text('Employee.EnglishName')}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="empStatus" label={text('Employee.Status')} rules={required}>
            <Select options={options(statuses(text))} />
          </Form.Item>
          <Form.Item name="phone" label={text('Employee.Contact')}>
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item
            name="email"
            label={text('Employee.Email')}
            rules={[{ type: 'email', message: text('Employee.InvalidEmail') }]}
          >
            <Input maxLength={100} />
          </Form.Item>
          <Form.Item name="entryDate" label={text('Employee.Start')}>
            <Input type="date" />
          </Form.Item>
          <Form.Item name="leaveDate" label={text('Employee.End')}>
            <Input type="date" />
          </Form.Item>
        </div>
      </FormSection>
      <FormSection title={text('Employee.Account')} defaultOpen>
        <Form.Item name="authUserId" label={text('Employee.User')}>
          <Select
            showSearch={search}
            options={[
              { value: 0, label: text('Employee.Unlinked') },
              ...data.users.filter((u) => !bound.has(u.value))
            ]}
          />
        </Form.Item>
        {row && !row.authUserId && (
          <Link to={'/auth/user?employee=' + row.id}>{text('Employee.CreateUser')}</Link>
        )}
        {row?.authUserId && status === 3 && account === row.authUserId ? (
          <Form.Item name="disableAccount" valuePropName="checked" preserve={false}>
            <Checkbox>{text('Employee.DisableUser')}</Checkbox>
          </Form.Item>
        ) : null}
      </FormSection>
      <FormSection title={text('Employee.Assignments')} defaultOpen>
        <Form.List name="assignments">
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name }) => (
                <section className={styles.link} key={key}>
                  <div className={styles.heading}>
                    {text('Employee.Assignment', { number: name + 1 })}
                    <Popconfirm
                      okText={ui('Button.Confirm')}
                      cancelText={ui('Button.Cancel')}
                      title={text('Employee.RemoveConfirm')}
                      onConfirm={() => remove(name)}
                    >
                      <Button size="small" danger type="text">
                        {text('Employee.Remove')}
                      </Button>
                    </Popconfirm>
                  </div>
                  <Form.Item hidden name={[name, 'id']}>
                    <InputNumber />
                  </Form.Item>
                  <Form.Item
                    name={[name, 'deptId']}
                    label={text('Employee.Department')}
                    rules={required}
                  >
                    <Select
                      showSearch={search}
                      disabled={!!row?.assignments[key]?.id}
                      options={depts}
                    />
                  </Form.Item>
                  <div className={styles.grid}>
                    <Form.Item
                      name={[name, 'empType']}
                      label={text('Employee.Type')}
                      rules={required}
                    >
                      <Select options={options(empTypes(text))} />
                    </Form.Item>
                    <Form.Item name={[name, 'sortIndex']} label={text('Department.Sort')}>
                      <InputNumber precision={0} />
                    </Form.Item>
                    <Form.Item name={[name, 'begDate']} label={ui('Form.StartDate')}>
                      <Input type="date" />
                    </Form.Item>
                    <Form.Item name={[name, 'endDate']} label={ui('Form.EndDate')}>
                      <Input type="date" />
                    </Form.Item>
                    <Form.Item name={[name, 'isPrimary']} valuePropName="checked">
                      <Checkbox>{text('Employee.Primary')}</Checkbox>
                    </Form.Item>
                    <Form.Item name={[name, 'isActived']} valuePropName="checked">
                      <Checkbox>{text('Employee.Enable')}</Checkbox>
                    </Form.Item>
                  </div>
                  <Form.Item name={[name, 'remark']} label={text('Employee.Note')}>
                    <Input maxLength={255} />
                  </Form.Item>
                </section>
              ))}
              <Button
                type="dashed"
                block
                onClick={() => add({ ...assignment(0, fields.length === 0), deptId: undefined })}
              >
                {text('Employee.Add')}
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
  const {
    ui,
    reference: { text }
  } = useLanguage()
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
  const title = dept
    ? text(target.row ? 'Department.Edit' : 'Department.Create')
    : text(target.row ? 'Employee.Edit' : 'Employee.Create')
  const cancel = () => {
    if (lock.current) return
    if (!form.isFieldsTouched()) return onClose()
    Modal.confirm({
      okText: ui('Button.Confirm'),
      cancelText: ui('Button.Cancel'),
      centered: true,
      title: text('Department.Discard'),
      onOk: onClose
    })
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
      message.success(ui('Message.SavedShort'))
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
        validateMessages={{ required: ui('Form.Fill', { name: '${label}' }) }}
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
        <Form.Item name="remark" label={text('Department.Remark')}>
          <Input.TextArea maxLength={255} rows={2} />
        </Form.Item>
      </Form>
    </EditorDrawer>
  )
}
