class Workcontext < Formula
  desc "Local, human-reviewed coding task handoffs"
  homepage "https://workcontext.me"
  url "https://registry.npmjs.org/@marowa-labs/workcontext/-/workcontext-0.2.2.tgz"
  sha256 "7a1c6397cf97e70a067a89c927647d17fafbcb8d7122378fa105373da100b760"
  license "MIT"

  depends_on "node"

  def install
    system "npm", "install", *std_npm_args
    bin.install_symlink libexec.glob("bin/*")
  end

  test do
    assert_match version.to_s, shell_output("#{bin}/workcontext --version")
  end
end
