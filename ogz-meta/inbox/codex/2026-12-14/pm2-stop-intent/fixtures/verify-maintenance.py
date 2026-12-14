import hashlib
import json
import pathlib
import subprocess

assert pathlib.Path('/run/ogz-helper-isolation.json').is_file(), 'Mandatory isolation absent'
payload = json.loads(pathlib.Path(__file__).with_name('maintenance-input.json').read_text())
installed = pathlib.Path('/usr/sbin/needrestart').read_text()
start = installed.index('my @sorted_override_rc_keys = sort keys')
end = installed.index('my @cmd = restart_cmd($rc);', start)
selection = installed[start:end] + 'push(@selected_services, $rc);\n}\n'
program = r'''
use strict; use warnings; use JSON::PP;
our %nrconf = (defno => 0, override_rc => {});
our $LOGPREF = '[isolated]';
sub nr_get_cgroup { return 'apt-daily-upgrade.service'; }
sub systemd_refuse_restart { return 0; }
my $input = decode_json(do { local $/; <STDIN> });
eval $input->{base}; die $@ if $@;
sub check {
  my %restart = map { $_ => 1 } qw(pm2-linuxuser.service pm2-another-user.service redis-server.service);
  my ($opt_r, $opt_b, $opt_p, $opt_o, $is_systemd) = ('a', 0, 0, 0, 1);
  my (@skipped_services, @refused_services, @selected_services);
  eval $input->{selection}; die $@ if $@;
  return { selected => [sort @selected_services], deferred => [sort @skipped_services] };
}
my $before = check();
eval $input->{candidate}; die $@ if $@;
my $after = check();
print encode_json({before => $before, after => $after});
'''
input_data = {**payload, 'selection': selection}
result = subprocess.run(['perl', '-e', program], input=json.dumps(input_data),
                        capture_output=True, text=True, timeout=10)
assert result.returncode == 0, result.stderr
observed = json.loads(result.stdout)
assert observed['before']['selected'] == ['pm2-another-user.service', 'pm2-linuxuser.service', 'redis-server.service']
assert observed['before']['deferred'] == []
assert observed['after']['selected'] == ['pm2-another-user.service', 'redis-server.service']
assert observed['after']['deferred'] == ['pm2-linuxuser.service']
observed['installed_source_sha256'] = hashlib.sha256(installed.encode()).hexdigest()
observed['selection_sha256'] = hashlib.sha256(selection.encode()).hexdigest()
observed['candidate_sha256'] = hashlib.sha256(payload['candidate'].encode()).hexdigest()
observed['scope'] = 'Actual installed needrestart selection block and current public base config, with synthetic service candidates/cgroup/refusal inputs. No package operations or service control executed.'
print(json.dumps(observed, indent=2))
