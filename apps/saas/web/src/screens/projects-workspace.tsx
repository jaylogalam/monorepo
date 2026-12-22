import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  Eye,
  FolderX,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react"
import * as React from "react"

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input, Textarea } from "@/components/ui/input"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WorkspaceShell } from "@/components/workspace-shell"
import {
  getQuotaStatus,
  getRolePermissions,
  PLANS,
  type Organization,
  type Project,
  type UserProfile,
} from "@/lib/workspace"

type ProjectsWorkspaceProps = {
  org: Organization
  orgs: Organization[]
  user: UserProfile
  onNavigate: (path: string) => void
  onSignOut: () => void
  onCreateProject: (name: string, description: string) => void
  onUpdateProject: (id: string, name: string, description: string) => void
  onToggleArchive: (id: string) => void
  onDeleteProject: (id: string) => void
}

type ProjectFilter = "all" | "active" | "archived"

export function ProjectsWorkspace({
  org,
  orgs,
  user,
  onNavigate,
  onSignOut,
  onCreateProject,
  onUpdateProject,
  onToggleArchive,
  onDeleteProject,
}: ProjectsWorkspaceProps) {
  const [filter, setFilter] = React.useState<ProjectFilter>("all")
  const [search, setSearch] = React.useState("")
  const [modalOpen, setModalOpen] = React.useState(false)
  const [editingProject, setEditingProject] = React.useState<Project | null>(
    null
  )
  const [nameInput, setNameInput] = React.useState("")
  const [descInput, setDescInput] = React.useState("")
  const [deletingProject, setDeletingProject] = React.useState<Project | null>(
    null
  )
  const [limitBanner, setLimitBanner] = React.useState(false)

  const perms = getRolePermissions(org.currentUserRole)
  const quota = getQuotaStatus(org)
  const atProjectCap =
    quota.projectsLimit !== null && quota.projectsUsed >= quota.projectsLimit

  const query = search.trim().toLowerCase()
  const filteredProjects = org.projects.filter((project) => {
    const matchesTab = filter === "all" || project.status === filter
    const matchesSearch =
      !query ||
      project.name.toLowerCase().includes(query) ||
      project.description.toLowerCase().includes(query)
    return matchesTab && matchesSearch
  })

  function openCreateModal() {
    if (atProjectCap) {
      setLimitBanner(true)
      return
    }
    setLimitBanner(false)
    setEditingProject(null)
    setNameInput("")
    setDescInput("")
    setModalOpen(true)
  }

  function openEditModal(project: Project) {
    setEditingProject(project)
    setNameInput(project.name)
    setDescInput(project.description)
    setModalOpen(true)
  }

  function handleSaveProject(event: React.FormEvent) {
    event.preventDefault()
    const trimmedName = nameInput.trim()
    if (!trimmedName) {
      return
    }
    if (editingProject) {
      onUpdateProject(editingProject.id, trimmedName, descInput.trim())
    } else {
      onCreateProject(trimmedName, descInput.trim())
    }
    setModalOpen(false)
  }

  return (
    <WorkspaceShell
      org={org}
      orgs={orgs}
      user={user}
      activeNav="projects"
      onNavigate={onNavigate}
      onSignOut={onSignOut}
      mobileAction={
        perms.canWriteProjects ? (
          <Button
            type="button"
            size="sm"
            onClick={openCreateModal}
            className="rounded-md"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New project</span>
          </Button>
        ) : null
      }
    >
      {/* Header */}
      <header className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Projects
          </h1>
          <p className="text-sm text-muted-foreground">
            Tenant-isolated demo module wired to role permissions and plan
            limits.
          </p>
        </div>

        {perms.canWriteProjects ? (
          <Button
            type="button"
            onClick={openCreateModal}
            className="hidden shrink-0 rounded-md md:inline-flex"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>New project</span>
          </Button>
        ) : null}
      </header>

      {/* Viewer Read-only Banner */}
      {!perms.canWriteProjects ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-md border border-border bg-muted/50 px-4 py-3 text-sm text-foreground"
        >
          <Eye
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>
            Signed in as <strong className="font-medium">Viewer</strong>.
            Project creation, editing, billing, and workspace settings are
            hidden and refused by the server.
          </span>
        </div>
      ) : null}

      {/* Project Limit Banner */}
      {limitBanner && atProjectCap ? (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center dark:text-amber-200"
        >
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {org.name} is on {PLANS[org.plan].name} ({quota.projectsUsed} of{" "}
              {quota.projectsLimit} projects). Creating a new project is blocked
              until under limit or upgraded.
            </span>
          </div>
          {perms.canSeeBilling ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onNavigate(`/${org.slug}/billing`)}
              className="shrink-0 rounded-md bg-background"
            >
              Upgrade plan
            </Button>
          ) : null}
        </div>
      ) : null}

      {/* Filter Toolbar + Table */}
      <section className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={filter}
            onValueChange={(value) => setFilter(String(value) as ProjectFilter)}
          >
            <TabsList aria-label="Project status filter">
              <TabsTrigger value="all">
                <span>All</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {org.projects.length}
                </span>
              </TabsTrigger>
              <TabsTrigger value="active">
                <span>Active</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {quota.activeProjects}
                </span>
              </TabsTrigger>
              <TabsTrigger value="archived">
                <span>Archived</span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {quota.archivedProjects}
                </span>
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter projects..."
              aria-label="Filter projects"
              className="pl-9"
            />
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-border">
              <tr>
                <th
                  scope="col"
                  className="py-2.5 pr-4 text-xs font-medium text-muted-foreground"
                >
                  Project
                </th>
                <th
                  scope="col"
                  className="px-4 py-2.5 text-xs font-medium text-muted-foreground"
                >
                  Status
                </th>
                <th
                  scope="col"
                  className="hidden px-4 py-2.5 text-right text-xs font-medium text-muted-foreground sm:table-cell"
                >
                  Updated
                </th>
                {perms.canWriteProjects ? (
                  <th scope="col" className="w-10 py-2.5 pl-4">
                    <span className="sr-only">Row actions</span>
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredProjects.map((project) => (
                <tr
                  key={project.id}
                  className="transition-colors hover:bg-muted/40"
                >
                  <td className="py-3.5 pr-4">
                    <div className="text-sm font-medium text-foreground">
                      {project.name}
                    </div>
                    {project.description ? (
                      <div className="mt-0.5 max-w-md text-xs text-muted-foreground">
                        {project.description}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap">
                    {project.status === "active" ? (
                      <Badge variant="success" dot>
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="default">Archived</Badge>
                    )}
                  </td>
                  <td className="hidden px-4 py-3.5 text-right font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums sm:table-cell">
                    {project.updated}
                  </td>
                  {perms.canWriteProjects ? (
                    <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                      <Menu>
                        <MenuTrigger
                          aria-label={`Actions for ${project.name}`}
                          className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          <MoreVertical className="size-4" aria-hidden="true" />
                        </MenuTrigger>
                        <MenuContent>
                          <MenuItem onClick={() => openEditModal(project)}>
                            <Pencil className="size-3.5" aria-hidden="true" />
                            <span>Edit</span>
                          </MenuItem>
                          <MenuItem onClick={() => onToggleArchive(project.id)}>
                            {project.status === "active" ? (
                              <>
                                <Archive
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                <span>Archive</span>
                              </>
                            ) : (
                              <>
                                <ArchiveRestore
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                <span>Restore</span>
                              </>
                            )}
                          </MenuItem>
                          <MenuItem
                            destructive
                            onClick={() => setDeletingProject(project)}
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </MenuItem>
                        </MenuContent>
                      </Menu>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>

          {filteredProjects.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <FolderX
                className="size-6 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                No matching projects
              </p>
              <p className="max-w-sm text-sm text-muted-foreground">
                Try clearing your search filter or create a new project in this
                organization.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      {/* Create / Edit Project Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingProject ? "Edit project" : "Create project"}
            </DialogTitle>
            <DialogDescription>
              Scoped to {org.name} and counted against your plan limit.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSaveProject}
            className="mt-4 flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="input-project-name"
                className="text-xs font-medium text-foreground"
              >
                Project name
              </label>
              <Input
                id="input-project-name"
                required
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Webhook Relay"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="input-project-desc"
                className="text-xs font-medium text-foreground"
              >
                Description{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <Textarea
                id="input-project-desc"
                rows={3}
                value={descInput}
                onChange={(e) => setDescInput(e.target.value)}
                placeholder="Verifies Stripe webhook signatures and retries cold-start deliveries."
              />
            </div>

            <DialogFooter>
              <DialogClose
                render={
                  <Button
                    type="button"
                    variant="outline"
                    className="rounded-md"
                  >
                    Cancel
                  </Button>
                }
              />
              <Button type="submit" className="rounded-md">
                {editingProject ? "Save changes" : "Create project"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Project Alert Dialog */}
      <AlertDialog
        open={Boolean(deletingProject)}
        onOpenChange={(open) => {
          if (!open) {
            setDeletingProject(null)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete project?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogDescription>
            This permanently removes{" "}
            <strong className="font-medium text-foreground">
              {deletingProject?.name}
            </strong>{" "}
            from {org.name}.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogClose
              render={
                <Button type="button" variant="outline" className="rounded-md">
                  Cancel
                </Button>
              }
            />
            <Button
              type="button"
              variant="destructive"
              className="rounded-md"
              onClick={() => {
                if (deletingProject) {
                  onDeleteProject(deletingProject.id)
                  setDeletingProject(null)
                }
              }}
            >
              Delete project
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </WorkspaceShell>
  )
}
